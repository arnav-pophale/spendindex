package com.spendindex.backend.controller;
import com.spendindex.backend.service.AccountService;
import com.spendindex.backend.service.AccountMailService;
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
    private final AccountMailService mail;
    public AuthController(AccountService accounts, AccountMailService mail) { this.accounts=accounts; this.mail=mail; }
    public record Email(@NotBlank @jakarta.validation.constraints.Email @Size(max=254) String email) {}
    public record Finish(@NotBlank @Pattern(regexp="[A-Za-z0-9_-]{43}") String token,
                         @NotBlank @Size(min=12,max=72) String password) {}
    public record Account(Long id, String email) {}
    public record Csrf(String headerName, String token) {}
    @GetMapping("/csrf")
    public Csrf csrf(CsrfToken token) { return new Csrf(token.getHeaderName(), token.getToken()); }
    @PostMapping("/register") @ResponseStatus(HttpStatus.ACCEPTED)
    public void register(@Valid @RequestBody Email input) { mail.register(input.email()); }
    @PostMapping("/resend-verification") @ResponseStatus(HttpStatus.ACCEPTED)
    public void resend(@Valid @RequestBody Email input) { mail.resend(input.email()); }
    @PostMapping("/forgot-password") @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgot(@Valid @RequestBody Email input) { mail.forgot(input.email()); }
    @PostMapping("/verify") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void verify(@Valid @RequestBody Finish input) { mail.finish(input.token(),input.password(),false); }
    @PostMapping("/reset-password") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@Valid @RequestBody Finish input) { mail.finish(input.token(),input.password(),true); }
    @GetMapping("/me")
    public Account me(Principal principal) {
        var user=accounts.require(principal.getName());
        return new Account(user.getId(),user.getEmail());
    }
}
