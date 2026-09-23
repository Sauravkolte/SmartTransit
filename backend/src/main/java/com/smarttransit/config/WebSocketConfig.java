package com.smarttransit.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        // In-memory message broker with destinations:
        // /topic for pub/sub broadcasts (e.g., /topic/tracking/bus/{busId}, /topic/tracking/route/{routeId})
        // /queue for user-specific point-to-point messages
        config.enableSimpleBroker("/topic", "/queue");
        // Prefix for messages destined for @MessageMapping annotated methods
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        // Native STOMP and SockJS fallback endpoints for real-time tracking
        registry.addEndpoint("/ws/tracking")
                .setAllowedOriginPatterns("*")
                .withSockJS();

        registry.addEndpoint("/ws/tracking")
                .setAllowedOriginPatterns("*");
    }
}
