package com.spendindex.backend.controller;
import com.spendindex.backend.model.Budget;
import com.spendindex.backend.service.BudgetService;
import com.spendindex.backend.service.RequestOwner;
import jakarta.validation.Valid;
import java.util.List;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/budgets")
public class BudgetController {
    private final BudgetService service;
    private final RequestOwner owner;
    public BudgetController(BudgetService service, RequestOwner owner) { this.service = service; this.owner = owner; }
    @GetMapping
    public List<Budget> getBudgets(Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.getAll(owner.get(principal, expected));
    }
    @PutMapping
    public Budget saveBudget(@Valid @RequestBody Budget input, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        return service.save(owner.get(principal, expected), input);
    }
    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteBudget(@PathVariable("id") Long id, Principal principal, @RequestHeader(value="X-Account-Id", required=false) String expected) {
        service.delete(owner.get(principal, expected), id);
    }
}
