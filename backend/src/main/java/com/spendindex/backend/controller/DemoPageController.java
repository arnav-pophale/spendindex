package com.spendindex.backend.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class DemoPageController {
    // Serve the same React bundle for direct links and refreshes on Railway.
    @GetMapping({"/demo", "/demo/"})
    public String demoPage() {
        return "forward:/index.html";
    }
}
