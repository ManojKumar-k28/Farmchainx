package com.FarmChainX.backend.Controller;

import java.util.List;
import java.util.Map;

import com.FarmChainX.backend.Dto.ApiResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.FarmChainX.backend.Model.SupportTicket;
import com.FarmChainX.backend.Model.TicketMessage;
import com.FarmChainX.backend.Service.SupportService;

@RestController
@RequestMapping("/api/v1/support")
public class SupportController {

    @Autowired
    private SupportService supportService;

    // ========== TICKET ENDPOINTS ==========

    @PostMapping("/tickets")
    @CacheEvict(value = { "supportStats", "tickets" }, allEntries = true)
    public ResponseEntity<ApiResponse<SupportTicket>> createTicket(@RequestBody SupportTicket ticket) {
        return ResponseEntity
                .ok(ApiResponse.success("Ticket created successfully", supportService.createTicket(ticket)));
    }

    @GetMapping("/tickets")
    @Cacheable(value = "tickets", key = "#userId + '-' + #status")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> getTickets(
            @RequestParam(required = false) String userId,
            @RequestParam(required = false) String status) {

        if (userId != null) {
            return ResponseEntity.ok(ApiResponse.success(supportService.getUserTickets(userId)));
        }
        if ("open".equalsIgnoreCase(status)) {
            return ResponseEntity.ok(ApiResponse.success(supportService.getOpenTickets()));
        }
        return ResponseEntity.ok(ApiResponse.success(supportService.getAllTickets()));
    }

    @GetMapping("/tickets/{id}")
    public ResponseEntity<ApiResponse<SupportTicket>> getTicketById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.success(supportService.getTicketById(id)));
    }

    @GetMapping("/tickets/search/{ticketId}")
    public ResponseEntity<ApiResponse<SupportTicket>> getTicketByTicketId(@PathVariable String ticketId) {
        return ResponseEntity.ok(ApiResponse.success(supportService.getTicketByTicketId(ticketId)));
    }

    @PatchMapping("/tickets/{id}/status")
    @CacheEvict(value = { "supportStats", "tickets" }, allEntries = true)
    public ResponseEntity<ApiResponse<SupportTicket>> updateTicketStatus(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        String status = request.get("status");
        return ResponseEntity
                .ok(ApiResponse.success("Ticket status updated", supportService.updateTicketStatus(id, status)));
    }

    @PatchMapping("/tickets/{id}/priority")
    @CacheEvict(value = "tickets", allEntries = true)
    public ResponseEntity<ApiResponse<SupportTicket>> updateTicketPriority(
            @PathVariable Long id,
            @RequestBody Map<String, String> request) {
        String priority = request.get("priority");
        return ResponseEntity
                .ok(ApiResponse.success("Ticket priority updated", supportService.updateTicketPriority(id, priority)));
    }

    // ========== MESSAGE ENDPOINTS ==========

    @PostMapping("/tickets/{ticketId}/messages")
    public ResponseEntity<ApiResponse<TicketMessage>> addMessageToTicket(
            @PathVariable Long ticketId,
            @RequestBody TicketMessage message) {
        return ResponseEntity
                .ok(ApiResponse.success("Message added", supportService.addMessageToTicket(ticketId, message)));
    }

    @GetMapping("/tickets/{ticketId}/messages")
    public ResponseEntity<ApiResponse<List<TicketMessage>>> getTicketMessages(@PathVariable Long ticketId) {
        return ResponseEntity.ok(ApiResponse.success(supportService.getTicketMessages(ticketId)));
    }

    // ========== NOTIFICATION ENDPOINTS ==========

    @GetMapping("/notifications/{userId}/{userRole}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getUserNotifications(
            @PathVariable String userId,
            @PathVariable String userRole) {
        var notifications = supportService.getUserNotifications(userId, userRole);
        long unreadCount = supportService.getUnreadNotificationCount(userId, userRole);
        return ResponseEntity.ok(ApiResponse.success(Map.of(
                "notifications", notifications,
                "unreadCount", unreadCount)));
    }

    @PutMapping("/notifications/{notificationId}/read")
    public ResponseEntity<ApiResponse<?>> markNotificationAsRead(@PathVariable Long notificationId) {
        return ResponseEntity.ok(ApiResponse.success("Read", supportService.markNotificationAsRead(notificationId)));
    }

    @PutMapping("/notifications/read-all/{userId}/{userRole}")
    public ResponseEntity<ApiResponse<?>> markAllNotificationsAsRead(
            @PathVariable String userId,
            @PathVariable String userRole) {
        supportService.markAllNotificationsAsRead(userId, userRole);
        return ResponseEntity.ok(ApiResponse.success("All read", null));
    }

    // ========== STATISTICS ENDPOINTS ==========

    @GetMapping("/stats")
    @Cacheable("supportStats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSupportStats() {
        return ResponseEntity.ok(ApiResponse.success(supportService.getSupportStats()));
    }

    // ========== ADMIN-ONLY ENDPOINTS ==========

    @GetMapping("/admin/users/{userId}/tickets")
    public ResponseEntity<ApiResponse<List<SupportTicket>>> getTicketsRelatedToUser(@PathVariable String userId) {
        return ResponseEntity.ok(ApiResponse.success(supportService.getTicketsRelatedToUser(userId)));
    }

    @GetMapping("/admin/tickets/{ticketId}/responses")
    public ResponseEntity<ApiResponse<List<TicketMessage>>> getAdminResponsesForTicket(@PathVariable Long ticketId) {
        return ResponseEntity.ok(ApiResponse.success(supportService.getAdminResponsesForTicket(ticketId)));
    }
}