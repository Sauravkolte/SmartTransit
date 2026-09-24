package com.smarttransit.driver.data.api;

import android.content.Context;
import androidx.annotation.NonNull;
import com.smarttransit.driver.util.SessionManager;
import java.io.IOException;
import okhttp3.Interceptor;
import okhttp3.Request;
import okhttp3.Response;

public class AuthInterceptor implements Interceptor {

    private final Context context;

    public AuthInterceptor(Context context) {
        this.context = context.getApplicationContext();
    }

    @NonNull
    @Override
    public Response intercept(@NonNull Chain chain) throws IOException {
        Request originalRequest = chain.request();
        Request.Builder builder = originalRequest.newBuilder();

        SessionManager sessionManager = SessionManager.getInstance(context);
        String token = sessionManager.getAccessToken();

        if (token != null && !token.trim().isEmpty()) {
            builder.header("Authorization", "Bearer " + token);
        }

        builder.header("Accept", "application/json");
        builder.header("Content-Type", "application/json");

        return chain.proceed(builder.build());
    }
}
