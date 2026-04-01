package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Service.NotificationService;
import com.FarmChainX.backend.Service.SseService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService service;
    private final SseService sseService;

    public NotificationController(NotificationService service, SseService sseService) {
        this.service = service;
        this.sseService = sseService;
    }

    @GetMapping(value = "/stream", produces = org.springframework.http.MediaType.TEXT_EVENT_STREAM_VALUE)
    public org.springframework.web.servlet.mvc.method.annotation.SseEmitter subscribe() {
        return sseService.subscribe();
    }

    @GetMapping
    public ResponseEntity<ApiResponse<?>> getUserNotifications(
            @RequestParam String userId,
            @RequestParam String role) {
        return ResponseEntity.ok(ApiResponse.success(service.getUserNotifications(userId, role)));
    }

    @GetMapping("/count")
    public ResponseEntity<ApiResponse<Long>> getUnreadCount(
            @RequestParam String userId,
            @RequestParam String role) {
        return ResponseEntity.ok(ApiResponse.success(service.getUnreadCount(userId, role)));
    }

    @PatchMapping("/{id}/read")
    public ResponseEntity<ApiResponse<?>> markAsRead(@PathVariable Long id) {
        service.markAsRead(id);
        return ResponseEntity.ok(ApiResponse.success("Notification marked as read", null));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<?>> markAllAsRead(
            @RequestParam String userId,
            @RequestParam String role) {
        service.markAllAsRead(userId, role);
        return ResponseEntity.ok(ApiResponse.success("All notifications marked as read", null));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<?>> deleteNotification(@PathVariable Long id) {
        service.deleteNotification(id);
        return ResponseEntity.ok(ApiResponse.success("Notification deleted", null));
    }
}
