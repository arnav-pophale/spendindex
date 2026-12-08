package com.spendwise.backend.controller;
import com.spendwise.backend.service.AccountService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AccountService accounts;
    public AuthController(AccountService accounts) { this.accounts = accounts; }
    public record Credentials(@NotBlank @Email @Size(max=254) String email,
                              @NotBlank @Size(min=12,max=72) String password) {}
    public record Account(Long id, String email) {}
    public record Csrf(String headerName, String token) {}
    @GetMapping("/csrf")
    public Csrf csrf(CsrfToken token) { return new Csrf(token.getHeaderName(), token.getToken()); }
    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
    public Account register(@Valid @RequestBody Credentials credentials) {
        var user = accounts.register(credentials.email(), credentials.password());
        return new Account(user.getId(), user.getEmail());
    }
    @GetMapping("/me")
    public Account me(Principal principal) {
        var user = accounts.require(principal.getName());
        return new Account(user.getId(), user.getEmail());
    }
}
