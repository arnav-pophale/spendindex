package com.spendindex.backend.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;
import java.util.List;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Email links contain random, single-use tokens. Only their hashes are stored. */
@Service
public class AccountMailService {
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwords;
    private final RestClient mail;
    private final String apiKey;
    private final String from;
    private final String baseUrl;
    private final SecureRandom random = new SecureRandom();
    public AccountMailService(JdbcTemplate jdbc, PasswordEncoder passwords, Environment environment,
            @Value("${BREVO_API_KEY:}") String apiKey,
            @Value("${APP_MAIL_FROM:}") String from,
            @Value("${APP_BASE_URL:http://localhost:5173}") String baseUrl) {
        this.jdbc=jdbc; this.passwords=passwords; this.apiKey=apiKey; this.from=from;
        var factory=new JdkClientHttpRequestFactory(HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build());
        factory.setReadTimeout(Duration.ofSeconds(10));
        this.mail=RestClient.builder().requestFactory(factory).baseUrl("https://api.brevo.com").build();
        URI uri=URI.create(baseUrl);
        if (uri.getHost()==null || uri.getUserInfo()!=null || uri.getQuery()!=null || uri.getFragment()!=null ||
                !("https".equals(uri.getScheme()) || ("http".equals(uri.getScheme()) &&
                  ("localhost".equals(uri.getHost()) || "127.0.0.1".equals(uri.getHost())))) ||
                !(uri.getPath().isEmpty() || "/".equals(uri.getPath()))) {
            throw new IllegalArgumentException("APP_BASE_URL must be an HTTPS origin (HTTP localhost allowed)");
        }
        if (environment.acceptsProfiles(Profiles.of("prod")) && (!"https".equals(uri.getScheme()) || apiKey.isBlank() || from.isBlank())) {
            throw new IllegalArgumentException("Production requires HTTPS APP_BASE_URL, BREVO_API_KEY and APP_MAIL_FROM");
        }
        this.baseUrl=baseUrl.replaceAll("/+$", "");
    }
    public void register(String email) {
        ensureMail();
        String normalized=AccountService.normalize(email);
        // Password is chosen only by the person who receives the verification link.
        jdbc.update("INSERT INTO app_users(email,password_hash) VALUES (?, '!unverified') ON CONFLICT (email) DO NOTHING", normalized);
        issue(normalized, "verify");
    }
    public void resend(String email) { ensureMail(); issue(AccountService.normalize(email), "verify"); }
    public void forgot(String email) { ensureMail(); issue(AccountService.normalize(email), "reset"); }
    private void ensureMail() {
        if (apiKey.isBlank() || from.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Email service unavailable");
    }
    private void issue(String email, String purpose) {
        ensureMail();
        byte[] bytes=new byte[32]; random.nextBytes(bytes);
        String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        boolean reset="reset".equals(purpose);
        int updated=jdbc.update("""
            UPDATE app_users SET email_token_hash=?, email_token_purpose=?,
                email_token_expires=now() + (? * interval '1 minute'), email_token_sent=now()
            WHERE email=? AND email_verified=?
              AND (email_token_sent IS NULL OR email_token_sent < now() - interval '60 seconds')
            """, hash(token), purpose, reset?30:60, email, reset);
        if (updated==0) return;
        String subject=reset?"Reset your SpendIndex password":"Verify your SpendIndex email";
        String text=(reset?"Choose a new password":"Verify your email and choose your password")+
            ":\n\n"+baseUrl+"/#"+purpose+"="+token+"\n\nThis link expires in "+(reset?30:60)+
            " minutes and can only be used once. If you did not request it, ignore this message.";
        try {
            mail.post().uri("/v3/smtp/email").header("api-key",apiKey)
                .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                .body(Map.of("sender",Map.of("name","SpendIndex","email",from),
                             "to",List.of(Map.of("email",email)),"subject",subject,"textContent",text))
                .retrieve().toBodilessEntity();
        }
        catch (RestClientException ex) {
            // Permit retry after a delivery failure without overwriting a newer token.
            jdbc.update("UPDATE app_users SET email_token_hash=NULL,email_token_purpose=NULL,email_token_expires=NULL,email_token_sent=NULL WHERE email=? AND email_token_hash=?",email,hash(token));
            // Do not expose mail provider internals or reveal account existence to the requester.
            org.slf4j.LoggerFactory.getLogger(AccountMailService.class).warn("Brevo failure: type={}, cause={}, status={}",
    ex.getClass().getSimpleName(),
    ex.getMostSpecificCause().getClass().getName(),
    ex instanceof org.springframework.web.client.RestClientResponseException r
        ? r.getStatusCode().value() : "N/A");
        }
    }
    public void finish(String token, String password, boolean reset) {
        if (password.length()<12 || password.getBytes(StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid password length");
        String encoded=passwords.encode(password);
        int updated=jdbc.update("""
            UPDATE app_users SET password_hash=?, email_verified=true, auth_version=auth_version+1,
                email_token_hash=NULL,email_token_purpose=NULL,email_token_expires=NULL,email_token_sent=NULL
            WHERE email_token_hash=? AND email_token_purpose=? AND email_verified=? AND email_token_expires>now()
            """,encoded,hash(token),reset?"reset":"verify",reset);
        if (updated!=1) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired link");
    }
    private static String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.US_ASCII))); }
        catch (NoSuchAlgorithmException ex) { throw new IllegalStateException(ex); }
    }
}
