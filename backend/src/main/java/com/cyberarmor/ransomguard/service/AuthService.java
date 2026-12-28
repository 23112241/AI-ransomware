package com.cyberarmor.ransomguard.service;

import com.cyberarmor.ransomguard.config.JwtUtils;
import com.cyberarmor.ransomguard.dto.AuthRequests;
import com.cyberarmor.ransomguard.dto.AuthResponses;
import com.cyberarmor.ransomguard.entity.Role;
import com.cyberarmor.ransomguard.entity.User;
import com.cyberarmor.ransomguard.exception.AppException;
import com.cyberarmor.ransomguard.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final AuthenticationManager authenticationManager;
    private final AuditLogService auditLogService;

    @PostConstruct
    public void seedInitialUsers() {
        if (userRepository.count() == 0) {
            log.info("Seeding initial security personnel accounts...");
            // Admin account
            User admin = User.builder()
                    .username("admin")
                    .email("admin@cyberarmor.io")
                    .password(passwordEncoder.encode("Admin@123456"))
                    .role(Role.ROLE_ADMIN)
                    .isActive(true)
                    .build();
            userRepository.save(admin);

            // SecOps account
            User secops = User.builder()
                    .username("secops")
                    .email("secops@cyberarmor.io")
                    .password(passwordEncoder.encode("Secops@123456"))
                    .role(Role.ROLE_SECOPS)
                    .isActive(true)
                    .build();
            userRepository.save(secops);

            // Standard User account
            User user = User.builder()
                    .username("analyst")
                    .email("analyst@cyberarmor.io")
                    .password(passwordEncoder.encode("Analyst@123456"))
                    .role(Role.ROLE_USER)
                    .isActive(true)
                    .build();
            userRepository.save(user);

            log.info("Default accounts created: admin/Admin@123456, secops/Secops@123456, analyst/Analyst@123456");
        }
    }

    @Transactional
    public AuthResponses.JwtAuthResponse login(AuthRequests.LoginRequest request, String ipAddress) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword())
        );

        User user = userRepository.findByUsername(request.getUsername())
                .or(() -> userRepository.findByEmail(request.getUsername()))
                .orElseThrow(() -> new AppException("Invalid username or password"));

        if (!user.getIsActive()) {
            throw new AppException("User account is deactivated. Contact Administrator.");
        }

        String accessToken = jwtUtils.generateToken(user.getUsername(), user.getRole());
        String refreshToken = jwtUtils.generateRefreshToken(user.getUsername());

        auditLogService.logAction(user.getUsername(), "USER_LOGIN", "AUTH", "Successful login authentication", ipAddress);

        return AuthResponses.JwtAuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(86400000L)
                .user(mapToDto(user))
                .build();
    }

    @Transactional
    public AuthResponses.JwtAuthResponse register(AuthRequests.RegisterRequest request, String ipAddress) {
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new AppException("Username is already taken");
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new AppException("Email is already registered");
        }

        String role = (request.getRole() != null && !request.getRole().isBlank()) 
                ? request.getRole() : Role.ROLE_USER;

        User user = User.builder()
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);
        auditLogService.logAction(savedUser.getUsername(), "USER_REGISTER", "AUTH", "New user registered: " + savedUser.getUsername(), ipAddress);

        String accessToken = jwtUtils.generateToken(savedUser.getUsername(), savedUser.getRole());
        String refreshToken = jwtUtils.generateRefreshToken(savedUser.getUsername());

        return AuthResponses.JwtAuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .expiresInMs(86400000L)
                .user(mapToDto(savedUser))
                .build();
    }

    public AuthResponses.JwtAuthResponse refreshToken(AuthRequests.RefreshTokenRequest request) {
        if (!jwtUtils.validateToken(request.getRefreshToken())) {
            throw new AppException("Invalid or expired refresh token");
        }

        String username = jwtUtils.extractUsername(request.getRefreshToken());
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException("User not found"));

        String newAccessToken = jwtUtils.generateToken(user.getUsername(), user.getRole());

        return AuthResponses.JwtAuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(request.getRefreshToken())
                .tokenType("Bearer")
                .expiresInMs(86400000L)
                .user(mapToDto(user))
                .build();
    }

    public AuthResponses.UserDto mapToDto(User user) {
        return AuthResponses.UserDto.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .role(user.getRole())
                .isActive(user.getIsActive())
                .createdAt(user.getCreatedAt())
                .build();
    }
}
