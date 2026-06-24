package com.resumeiq.backend.filter;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import java.io.IOException;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class RateLimitingFilter implements Filter {

    private final Map<String, TokenBucket> ipBucketMap = new ConcurrentHashMap<>();
    
    private static final int MAX_TOKENS = 5;
    private static final long REFILL_TIME_MS = 60000; // Refill 1 token every minute

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        
        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String path = httpRequest.getRequestURI();
        if (path.startsWith("/api/resume/analyze")) {
            String ip = httpRequest.getRemoteAddr();
            TokenBucket bucket = ipBucketMap.computeIfAbsent(ip, k -> new TokenBucket(MAX_TOKENS));

            synchronized (bucket) {
                bucket.refill(REFILL_TIME_MS);
                if (bucket.tryConsume()) {
                    chain.doFilter(request, response);
                } else {
                    httpResponse.setStatus(429); // HTTP 429 Too Many Requests
                    httpResponse.setContentType("application/json");
                    httpResponse.getWriter().write("{\"error\": \"Rate limit exceeded. Please wait a minute before scanning again.\"}");
                }
            }
        } else {
            chain.doFilter(request, response);
        }
    }

    private static class TokenBucket {
        private int tokens;
        private long lastRefillTime;

        public TokenBucket(int maxTokens) {
            this.tokens = maxTokens;
            this.lastRefillTime = System.currentTimeMillis();
        }

        public void refill(long refillTimeMs) {
            long now = System.currentTimeMillis();
            long timePassed = now - lastRefillTime;
            if (timePassed >= refillTimeMs) {
                int tokensToAdd = (int) (timePassed / refillTimeMs);
                if (tokensToAdd > 0) {
                    tokens = Math.min(MAX_TOKENS, tokens + tokensToAdd);
                    lastRefillTime = now;
                }
            }
        }

        public boolean tryConsume() {
            if (tokens > 0) {
                tokens--;
                return true;
            }
            return false;
        }
    }
}
