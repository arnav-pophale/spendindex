package com.spendindex.backend.controller;
import com.spendindex.backend.model.Transaction;
import com.spendindex.backend.service.TransactionService;
import com.spendindex.backend.service.RequestOwner;
import jakarta.validation.Valid;
import java.util.List;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api")
public class TransactionController {
    private final TransactionService service;
    private final RequestOwner owner;
    public TransactionController(TransactionService service, RequestOwner owner) { this.service = service; this.owner = owner; }
    @GetMapping("/hello") public String hello() { return "SpendIndex backend is running"; }
    @GetMapping("/transactions")
    public List<Transaction> getTransactions(Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.getAllTransactions(owner.get(principal, expected));
    }
    @GetMapping("/transactions/{id}")
    public Transaction getTransactionById(@PathVariable("id") Long id, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.getTransactionById(owner.get(principal, expected), id);
    }
    @PostMapping("/transactions") @ResponseStatus(HttpStatus.CREATED)
    public Transaction createTransaction(@Valid @RequestBody Transaction input, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.createTransaction(owner.get(principal, expected), input);
    }
    @PutMapping("/transactions/{id}")
    public Transaction updateTransaction(@PathVariable("id") Long id, @Valid @RequestBody Transaction input, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.updateTransaction(owner.get(principal, expected), id, input);
    }
    @DeleteMapping("/transactions/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTransaction(@PathVariable("id") Long id, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        service.deleteTransaction(owner.get(principal, expected), id);
    }
}
