package com.spendindex.backend.service;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
@Component
public class RequestOwner {
    private final AccountService accounts;
    public RequestOwner(AccountService accounts) { this.accounts = accounts; }
    public Long get(Principal principal, String expectedAccount) {
        if (principal == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        Long id = accounts.require(principal.getName()).getId();
        if (expectedAccount != null && !id.toString().equals(expectedAccount)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account changed");
        }
        return id;
    }
}
