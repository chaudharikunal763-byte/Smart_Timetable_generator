package com.timetable;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.util.StringUtils;

import java.awt.Desktop;
import java.net.URI;

@SpringBootApplication
public class TimetableApplication {

    private static final Logger log = LoggerFactory.getLogger(TimetableApplication.class);

    private final Environment env;

    public TimetableApplication(Environment env) {
        this.env = env;
    }

    public static void main(String[] args) {
        SpringApplication.run(TimetableApplication.class, args);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void openBrowser() {
        if (!Boolean.parseBoolean(env.getProperty("app.open-browser", "false"))) {
            return;
        }
        String port = env.getProperty("server.port", "8080");
        String contextPath = env.getProperty("server.servlet.context-path", "");
        String url  = "http://localhost:" + port + (StringUtils.hasText(contextPath) ? contextPath : "");
        log.info("\n\uD83C\uDF10 Application started \u2192 {}\n", url);
        try {
            if (Desktop.isDesktopSupported()) {
                Desktop.getDesktop().browse(new URI(url));
            }
        } catch (Exception e) {
            log.warn("Could not open browser automatically: {}", e.getMessage());
        }
    }
}
