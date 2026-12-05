package com.authapp.service;

import com.authapp.dto.AdminCreateUserRequest;
import com.authapp.dto.AdminUpdateUserRequest;
import com.authapp.dto.UserResponse;
import com.authapp.exception.BusinessRuleException;
import com.authapp.exception.DuplicateResourceException;
import com.authapp.exception.ResourceNotFoundException;
import com.authapp.model.Order;
import com.authapp.model.Role;
import com.authapp.model.User;
import com.authapp.repository.OrderRepository;
import com.authapp.repository.UserRepository;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service de gestion des profils utilisateurs et des comptes par l'administrateur.
 */
@Service
public class UserService {

    private final UserRepository userRepository;
    private final OrderRepository orderRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            OrderRepository orderRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));
        return UserResponse.fromEntity(user);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "id"))
                .stream()
                .map(UserResponse::fromEntity)
                .toList();
    }

    @Transactional
    public UserResponse createUserByAdmin(AdminCreateUserRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String trimmedUsername = request.getUsername().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Un compte utilise déjà cette adresse email.");
        }
        if (userRepository.existsByUsername(trimmedUsername)) {
            throw new DuplicateResourceException("Ce nom d'utilisateur est déjà pris.");
        }

        User user = new User(
                trimmedUsername,
                normalizedEmail,
                passwordEncoder.encode(request.getPassword()),
                request.getRole()
        );
        return UserResponse.fromEntity(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUserByAdmin(
            Long id,
            AdminUpdateUserRequest request,
            String currentAdminEmail
    ) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String trimmedUsername = request.getUsername().trim();

        if (!user.getEmail().equalsIgnoreCase(normalizedEmail)
                && userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Un autre compte utilise déjà cette adresse email.");
        }
        if (!user.getUsername().equalsIgnoreCase(trimmedUsername)
                && userRepository.existsByUsername(trimmedUsername)) {
            throw new DuplicateResourceException("Un autre compte utilise déjà ce nom d'utilisateur.");
        }

        if (currentAdminEmail != null
                && user.getEmail().equalsIgnoreCase(currentAdminEmail)
                && request.getRole() != Role.ADMIN) {
            throw new BusinessRuleException("Vous ne pouvez pas retirer votre propre rôle administrateur.");
        }

        user.setUsername(trimmedUsername);
        user.setEmail(normalizedEmail);
        user.setRole(request.getRole());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            String rawPassword = request.getPassword();
            if (rawPassword.length() < 6 || rawPassword.length() > 100) {
                throw new BusinessRuleException("Le mot de passe doit contenir entre 6 et 100 caractères.");
            }
            user.setPassword(passwordEncoder.encode(rawPassword));
        }

        return UserResponse.fromEntity(userRepository.save(user));
    }

    @Transactional
    public void deleteUserByAdmin(Long id, String currentAdminEmail) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));

        if (currentAdminEmail != null && user.getEmail().equalsIgnoreCase(currentAdminEmail)) {
            throw new BusinessRuleException("Vous ne pouvez pas supprimer votre propre compte administrateur.");
        }

        List<Order> userOrders = orderRepository.findByUserId(id);
        for (Order order : userOrders) {
            order.setUser(null);
        }
        if (!userOrders.isEmpty()) {
            orderRepository.saveAll(userOrders);
        }

        userRepository.delete(user);
    }
}
