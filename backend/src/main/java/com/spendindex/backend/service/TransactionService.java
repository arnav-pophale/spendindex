package com.spendindex.backend.service;
import com.spendindex.backend.model.Transaction;
import com.spendindex.backend.repository.TransactionRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
@Service
public class TransactionService {
    private final TransactionRepository repository;
    public TransactionService(TransactionRepository repository) { this.repository = repository; }
    @Transactional(readOnly = true)
    public List<Transaction> getAllTransactions(Long owner) { return repository.findAllByUserId(owner); }
    @Transactional
    public Transaction createTransaction(Long owner, Transaction input) {
        Transaction created = new Transaction(input.getMerchant(), input.getAmount(), input.getCategory(), input.getTransactionDate());
        created.assignOwner(owner);
        return repository.save(created);
    }
    @Transactional(readOnly = true)
    public Transaction getTransactionById(Long owner, Long id) {
        return repository.findByIdAndUserId(id, owner).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }
    @Transactional
    public void deleteTransaction(Long owner, Long id) { repository.delete(getTransactionById(owner, id)); }
    @Transactional
    public Transaction updateTransaction(Long owner, Long id, Transaction input) {
        Transaction existing = getTransactionById(owner, id);
        existing.setMerchant(input.getMerchant()); existing.setAmount(input.getAmount());
        existing.setCategory(input.getCategory()); existing.setTransactionDate(input.getTransactionDate());
        return repository.save(existing);
    }
}
