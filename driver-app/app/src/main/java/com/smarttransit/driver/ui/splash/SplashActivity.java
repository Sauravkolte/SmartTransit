package com.smarttransit.driver.ui.splash;

import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import androidx.appcompat.app.AppCompatActivity;

import com.smarttransit.driver.databinding.ActivitySplashBinding;
import com.smarttransit.driver.ui.auth.LoginActivity;
import com.smarttransit.driver.ui.dashboard.DashboardActivity;
import com.smarttransit.driver.util.Constants;
import com.smarttransit.driver.util.SessionManager;

public class SplashActivity extends AppCompatActivity {

    private ActivitySplashBinding binding;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        binding = ActivitySplashBinding.inflate(getLayoutInflater());
        setContentView(binding.getRoot());

        new Handler(Looper.getMainLooper()).postDelayed(this::checkAuthAndRoute, Constants.SPLASH_DELAY_MS);
    }

    private void checkAuthAndRoute() {
        SessionManager sessionManager = SessionManager.getInstance(this);
        Intent intent;
        if (sessionManager.isLoggedIn()) {
            intent = new Intent(SplashActivity.this, DashboardActivity.class);
        } else {
            intent = new Intent(SplashActivity.this, LoginActivity.class);
        }
        startActivity(intent);
        finish();
    }
}
