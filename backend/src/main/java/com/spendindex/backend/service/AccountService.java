package com.spendindex.backend.service;
import com.spendindex.backend.model.AppUser;
import com.spendindex.backend.repository.AppUserRepository;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
@Service
public class AccountService {
    private final AppUserRepository users;
    public AccountService(AppUserRepository users) {
        this.users = users;
    }
    public static String normalize(String email) { return email.strip().toLowerCase(Locale.ROOT); }
    public AppUser require(String email) {
        return users.findByEmail(normalize(email)).filter(AppUser::isEmailVerified).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }
}
