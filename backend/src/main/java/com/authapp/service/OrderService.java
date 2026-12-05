package com.authapp.service;

import com.authapp.dto.AdminStatsResponse;
import com.authapp.dto.CreateOrderRequest;
import com.authapp.dto.OrderItemRequest;
import com.authapp.dto.OrderResponse;
import com.authapp.exception.BusinessRuleException;
import com.authapp.exception.ResourceNotFoundException;
import com.authapp.model.Order;
import com.authapp.model.OrderItem;
import com.authapp.model.OrderStatus;
import com.authapp.model.PaymentStatus;
import com.authapp.model.Product;
import com.authapp.model.User;
import com.authapp.repository.OrderRepository;
import com.authapp.repository.ProductRepository;
import com.authapp.repository.UserRepository;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service métier gérant les commandes (paiement à la livraison), le stock et les statistiques admin.
 */
@Service
public class OrderService {

    public static final BigDecimal FREE_SHIPPING_THRESHOLD = new BigDecimal("500.00");
    public static final BigDecimal STANDARD_SHIPPING_FEE = new BigDecimal("35.00");

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public OrderService(
            OrderRepository orderRepository,
            ProductRepository productRepository,
            UserRepository userRepository
    ) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request, String authenticatedEmail) {
        User user = null;
        if (authenticatedEmail != null && !authenticatedEmail.isBlank()) {
            user = userRepository.findByEmail(authenticatedEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        }

        Map<Long, Integer> mergedQuantities = mergeRequestedItems(request.getItems());

        Order order = new Order();
        order.setUser(user);
        order.setFullName(request.getFullName().trim());
        order.setPhone(request.getPhone().trim());
        order.setCity(request.getCity().trim());
        order.setAddress(request.getAddress().trim());
        order.setNote(request.getNote() != null && !request.getNote().isBlank() ? request.getNote().trim() : null);
        order.setPaymentMethod("CASH_ON_DELIVERY");
        order.setPaymentStatus(PaymentStatus.UNPAID);
        order.setStatus(OrderStatus.PENDING);

        BigDecimal subtotal = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> entry : mergedQuantities.entrySet()) {
            Long productId = entry.getKey();
            int quantity = entry.getValue();

            Product product = productRepository.findByIdAndActiveTrue(productId)
                    .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable ou indisponible (ID " + productId + ")."));

            if (product.getStock() < quantity) {
                throw new BusinessRuleException(
                        "Stock insuffisant pour « " + product.getName() + " » (disponible : " + product.getStock() + ")."
                );
            }

            product.setStock(product.getStock() - quantity);
            productRepository.save(product);

            OrderItem item = new OrderItem(product, quantity);
            order.addItem(item);

            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(quantity));
            subtotal = subtotal.add(lineTotal);
        }

        BigDecimal shippingFee = subtotal.compareTo(FREE_SHIPPING_THRESHOLD) >= 0
                ? BigDecimal.ZERO
                : STANDARD_SHIPPING_FEE;

        order.setSubtotal(subtotal);
        order.setShippingFee(shippingFee);
        order.setTotal(subtotal.add(shippingFee));

        Order saved = orderRepository.save(order);
        return OrderResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getMyOrders(String email) {
        return orderRepository.findByUserEmailOrderByCreatedAtDesc(email)
                .stream()
                .map(OrderResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse getOrderForUser(Long orderId, String email, boolean isAdmin) {
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable."));

        if (!isAdmin) {
            if (order.getUser() == null || !order.getUser().getEmail().equalsIgnoreCase(email)) {
                throw new AccessDeniedException("Vous ne pouvez consulter que vos propres commandes.");
            }
        }
        return OrderResponse.fromEntity(order);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getAllOrders(OrderStatus status) {
        List<Order> orders = status == null
                ? orderRepository.findAllByOrderByCreatedAtDesc()
                : orderRepository.findByStatusOrderByCreatedAtDesc(status);

        return orders.stream()
                .map(OrderResponse::fromEntity)
                .toList();
    }

    @Transactional
    public OrderResponse updateOrderStatus(Long orderId, OrderStatus nextStatus) {
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Commande introuvable."));

        OrderStatus currentStatus = order.getStatus();
        if (!currentStatus.canTransitionTo(nextStatus)) {
            throw new BusinessRuleException(
                    "Transition de statut non autorisée : " + currentStatus + " -> " + nextStatus
            );
        }

        if (nextStatus == OrderStatus.CANCELLED) {
            restoreStock(order);
        } else if (nextStatus == OrderStatus.DELIVERED) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }

        order.setStatus(nextStatus);
        Order saved = orderRepository.save(order);
        return OrderResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public AdminStatsResponse getAdminStats() {
        long totalOrders = orderRepository.count();
        BigDecimal revenueDelivered = orderRepository.sumTotalByStatus(OrderStatus.DELIVERED);
        long pendingOrders = orderRepository.countByStatus(OrderStatus.PENDING);
        long outOfStockProducts = productRepository.countByActiveTrueAndStockLessThanEqual(0);

        return new AdminStatsResponse(
                totalOrders,
                revenueDelivered != null ? revenueDelivered : BigDecimal.ZERO,
                pendingOrders,
                outOfStockProducts
        );
    }

    private Map<Long, Integer> mergeRequestedItems(List<OrderItemRequest> items) {
        Map<Long, Integer> merged = new LinkedHashMap<>();
        for (OrderItemRequest item : items) {
            if (item.getProductId() == null || item.getQuantity() == null || item.getQuantity() < 1) {
                throw new BusinessRuleException("Chaque ligne de commande doit contenir un parfum et une quantité valide.");
            }
            merged.merge(item.getProductId(), item.getQuantity(), Integer::sum);
        }
        return merged;
    }

    private void restoreStock(Order order) {
        for (OrderItem item : order.getItems()) {
            Product product = item.getProduct();
            if (product != null) {
                product.setStock(product.getStock() + item.getQuantity());
                productRepository.save(product);
            }
        }
    }
}
