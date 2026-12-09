package com.spendindex.backend.model;
import jakarta.persistence.*;
@Entity
@Table(name = "app_users")
public class AppUser {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 254)
    private String email;
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;
    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified;
    @Column(name = "auth_version", nullable = false)
    private long authVersion;
    protected AppUser() {}
    public AppUser(String email, String passwordHash) {
        this.email = email; this.passwordHash = passwordHash;
    }
    public boolean isEmailVerified() { return emailVerified; }
    public long getAuthVersion() { return authVersion; }
    public Long getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
}
