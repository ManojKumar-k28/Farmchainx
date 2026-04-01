package com.FarmChainX.backend.Model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.time.LocalDateTime;

import java.util.Collection;
import java.util.List;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User implements UserDetails {

    @Id
    @com.fasterxml.jackson.annotation.JsonProperty("id")
    private String id;

    @jakarta.persistence.Transient
    @com.fasterxml.jackson.annotation.JsonProperty("userId") // For frontend compatibility
    public String getUserId() {
        return id;
    }

    @Column(nullable = false)
    private String name;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false)
    private String role; // Added role field

    @Column(unique = true, nullable = false)
    private String phone;
    
    @Builder.Default
    private Boolean blocked = false;

    private LocalDateTime blockedUntil;

    @Column(nullable = false)
    @Builder.Default
    private Double balance = 0.0;

    @Builder.Default
    private Boolean verified = false;
    private String verificationToken;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @jakarta.persistence.PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    private String resetToken;
    private LocalDateTime resetTokenExpiry;

    private String state;
    private String district;
    private String location;
    private String profileImageUrl;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role));
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        if (blocked != null && blocked) return false;
        if (blockedUntil != null && blockedUntil.isAfter(LocalDateTime.now())) return false;
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true; // Bypass verification requirement for testing
    }
}