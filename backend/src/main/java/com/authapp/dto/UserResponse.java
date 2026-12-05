package com.authapp.dto;

import com.authapp.model.Role;
import com.authapp.model.User;
import java.time.LocalDateTime;

/**
 * Représentation publique d'un utilisateur (sans mot de passe).
 */
public record UserResponse(
        Long id,
        String username,
        String email,
        Role role,
        LocalDateTime createdAt
) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getRole(),
                user.getCreatedAt()
        );
    }
}
