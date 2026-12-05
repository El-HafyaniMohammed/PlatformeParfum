package com.authapp.repository;

import com.authapp.model.Product;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

/**
 * Repository JPA pour le catalogue de parfums.
 */
public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {

    Optional<Product> findByIdAndActiveTrue(Long id);

    List<Product> findAllByOrderByCreatedAtDesc();

    long countByActiveTrueAndStockLessThanEqual(int threshold);

    @Query("SELECT DISTINCT p.family FROM Product p WHERE p.active = true AND p.family IS NOT NULL AND p.family <> '' ORDER BY p.family ASC")
    List<String> findDistinctActiveFamilies();
}
