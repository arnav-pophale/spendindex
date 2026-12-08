package com.spendwise.backend.service;
import com.spendwise.backend.model.AppUser;
import com.spendwise.backend.repository.AppUserRepository;
import java.util.Locale;
import java.nio.charset.StandardCharsets;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
@Service
public class AccountService {
    private final AppUserRepository users;
    private final PasswordEncoder passwords;
    public AccountService(AppUserRepository users, PasswordEncoder passwords) {
        this.users = users; this.passwords = passwords;
    }
    public static String normalize(String email) { return email.strip().toLowerCase(Locale.ROOT); }
    public AppUser register(String email, String password) {
        String normalized = normalize(email);
        if (password.length() < 12 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use at least 12 characters and at most 72 UTF-8 bytes");
        }
        try { return users.saveAndFlush(new AppUser(normalized, passwords.encode(password))); }
        catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Account could not be created");
        }
    }
    public AppUser require(String email) {
        return users.findByEmail(normalize(email)).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
