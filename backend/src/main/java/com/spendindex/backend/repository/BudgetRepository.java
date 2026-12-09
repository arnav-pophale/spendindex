package com.spendindex.backend.repository;

import com.spendindex.backend.model.Budget;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BudgetRepository extends JpaRepository<Budget, Long> {
    List<Budget> findAllByUserId(Long userId);
    Optional<Budget> findByIdAndUserId(Long id, Long userId);
    Optional<Budget> findByUserIdAndMonthAndCategory(Long userId, String month, String category);

    @Modifying
    @Query(value = """
        INSERT INTO budgets (user_id, budget_month, category, amount)
        VALUES (:userId, :month, :category, :amount)
        ON CONFLICT (user_id, budget_month, category) DO UPDATE SET amount = EXCLUDED.amount
        """, nativeQuery = true)
    int upsert(@Param("userId") Long userId, @Param("month") String month, @Param("category") String category,
               @Param("amount") BigDecimal amount);
}
