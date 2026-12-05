package com.authapp.service;

import com.authapp.dto.AuthResponse;
import com.authapp.dto.LoginRequest;
import com.authapp.dto.RegisterRequest;
import com.authapp.dto.UserResponse;
import com.authapp.exception.DuplicateResourceException;
import com.authapp.exception.ResourceNotFoundException;
import com.authapp.model.Role;
import com.authapp.model.User;
import com.authapp.repository.UserRepository;
import com.authapp.security.JwtService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service métier gérant l'inscription et l'authentification des utilisateurs.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public UserResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String normalizedUsername = request.getUsername().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("Cet email est déjà utilisé.");
        }
        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new DuplicateResourceException("Ce nom d'utilisateur est déjà utilisé.");
        }

        User user = new User(
                normalizedUsername,
                normalizedEmail,
                passwordEncoder.encode(request.getPassword()),
                Role.USER
        );

        User savedUser = userRepository.save(user);
        return UserResponse.fromEntity(savedUser);
    }

    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();

        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Utilisateur introuvable."));

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, "Bearer", UserResponse.fromEntity(user));
    }
}
