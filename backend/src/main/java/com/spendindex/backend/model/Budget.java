package com.spendindex.backend.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

@Entity
@Table(name = "budgets", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "budget_month", "category"}))
public class Budget {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "user_id")
    private Long userId;
    public void assignOwner(Long ownerId) { this.userId = ownerId; }
    @NotBlank @Pattern(regexp = "\\d{4}-(0[1-9]|1[0-2])")
    @Column(name = "budget_month", nullable = false, length = 7)
    private String month;
    @NotBlank @Pattern(regexp = "Overall|Food|Groceries|Shopping|Transportation|Entertainment|Bills|Other")
    @Column(nullable = false, length = 40)
    private String category;
    @NotNull @Positive @Digits(integer = 8, fraction = 2)
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;
    public Budget() {}
    public Budget(String month, String category, BigDecimal amount) {
        this.month = month; this.category = category; this.amount = amount;
    }
    public Long getId() { return id; }
    public String getMonth() { return month; }
    public void setMonth(String month) { this.month = month; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
}
