package com.spendindex.backend.service;

import com.spendindex.backend.model.Budget;
import com.spendindex.backend.repository.BudgetRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class BudgetService {
    private final BudgetRepository repository;
    public BudgetService(BudgetRepository repository) { this.repository = repository; }

    @Transactional(readOnly = true)
    public List<Budget> getAll(Long owner) { return repository.findAllByUserId(owner); }

    @Transactional
    public Budget save(Long owner, Budget budget) {
        repository.upsert(owner, budget.getMonth(), budget.getCategory(), budget.getAmount());
        return repository.findByUserIdAndMonthAndCategory(owner, budget.getMonth(), budget.getCategory()).orElseThrow();
    }

    @Transactional
    public void delete(Long owner, Long id) {
        Budget budget = repository.findByIdAndUserId(id, owner).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found"));
        repository.delete(budget);
    }
}
