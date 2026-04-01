package com.FarmChainX.backend.Service;

import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendEmail(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom("no-reply@farmchainx.com");
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        mailSender.send(message);
    }

    public void sendSimpleEmail(String to, String subject, String body) {
        sendEmail(to, subject, body);
    }

    public void sendVerificationEmail(String to, String token) {
        String subject = "Verify your FarmChainX Account";
        String link = "http://localhost:4200/verify?token=" + token; // Frontend link
        String body = "Welcome to FarmChainX! Please verify your account by clicking the link below:\n\n" + link;
        sendEmail(to, subject, body);
    }

    public void sendPasswordResetEmail(String to, String token) {
        String subject = "Reset your FarmChainX Password";
        String link = "http://localhost:4200/reset-password?token=" + token; // Frontend link
        String body = "To reset your password, click the link below. This link expires in 15 minutes:\n\n" + link;
        sendEmail(to, subject, body);
    }
}
