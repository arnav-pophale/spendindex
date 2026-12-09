package com.spendindex.backend.config;
import com.spendindex.backend.repository.AppUserRepository;
import com.spendindex.backend.service.AccountService;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import com.spendindex.backend.model.AppUser;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpStatus;
@Configuration
public class SecurityConfig {
    private static final String[] PUBLIC_AUTH = {"/api/auth/register", "/api/auth/login", "/api/auth/resend-verification", "/api/auth/forgot-password", "/api/auth/verify", "/api/auth/reset-password"};
    private static class AccountPrincipal extends User {
        private final long version;
        AccountPrincipal(AppUser user) {
            super(user.getEmail(), user.getPasswordHash(), user.isEmailVerified(), true, true, true,
                  AuthorityUtils.createAuthorityList("ROLE_USER"));
            this.version=user.getAuthVersion();
        }
    }
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }
    @Bean UserDetailsService users(AppUserRepository repository) {
        return email -> repository.findByEmail(AccountService.normalize(email))
            .map(AccountPrincipal::new)
            .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
    }
    @Bean SecurityFilterChain security(HttpSecurity http, AppUserRepository repository) throws Exception {
        http.authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET, "/", "/demo", "/demo/", "/index.html", "/assets/**", "/favicon.svg", "/icons.svg", "/health", "/api/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.HEAD, "/", "/demo", "/demo/", "/index.html", "/assets/**", "/favicon.svg", "/icons.svg", "/health").permitAll()
                .requestMatchers(HttpMethod.POST, PUBLIC_AUTH).permitAll()
                .requestMatchers("/api/**").authenticated()
                .anyRequest().denyAll())
            .exceptionHandling(errors -> errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
            .formLogin(form -> form.loginProcessingUrl("/api/auth/login")
                .usernameParameter("email")
                .successHandler((request, response, authentication) -> response.setStatus(204))
                .failureHandler((request, response, exception) -> response.setStatus(401)))
            .logout(logout -> logout.logoutUrl("/api/auth/logout")
                .invalidateHttpSession(true).clearAuthentication(true).deleteCookies("JSESSIONID")
                .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204)))
            .headers(headers -> headers.referrerPolicy(policy -> policy.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER)))
            .requestCache(cache -> cache.disable());
        // Basic single-instance global cap on expensive password operations.
        // A production service should additionally use distributed per-client limits.
        http.addFilterBefore(new OncePerRequestFilter() {
            private long windowStarted = System.nanoTime();
            private int attempts;
            private synchronized boolean admit() {
                long now = System.nanoTime();
                if (now - windowStarted >= 60_000_000_000L) {
                    windowStarted = now;
                    attempts = 0;
                }
                if (attempts >= 60) return false;
                attempts++;
                return true;
            }
            @Override protected void doFilterInternal(HttpServletRequest request,
                    HttpServletResponse response, FilterChain chain) throws ServletException, IOException {
                String path = request.getServletPath();
                if ("POST".equals(request.getMethod()) &&
                        java.util.Arrays.asList(PUBLIC_AUTH).contains(path) && !admit()) {
                    response.setStatus(429);
                    response.setHeader("Retry-After", "60");
                    return;
                }
                var auth=SecurityContextHolder.getContext().getAuthentication();
                if (path.startsWith("/api/") && !"/api/auth/csrf".equals(path) &&
                        !java.util.Arrays.asList(PUBLIC_AUTH).contains(path) &&
                        auth != null && auth.getPrincipal() instanceof AccountPrincipal principal) {
                    var account=repository.findByEmail(principal.getUsername());
                    if (account.isEmpty() || !account.get().isEmailVerified() || account.get().getAuthVersion()!=principal.version) {
                        SecurityContextHolder.clearContext();
                        var session=request.getSession(false);
                        if (session!=null) session.invalidate();
                        response.setStatus(401);
                        return;
                    }
                }
                chain.doFilter(request, response);
            }
        }, UsernamePasswordAuthenticationFilter.class);
        // Keep Spring Security's default session-based CSRF protection and session fixation protection enabled.
        return http.build();
    }
}
