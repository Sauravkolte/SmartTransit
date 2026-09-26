package com.smarttransit.driver.data.api;

import android.content.Context;
import com.smarttransit.driver.util.Constants;
import java.util.concurrent.TimeUnit;
import okhttp3.OkHttpClient;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

public class ApiClient {

    private static volatile ApiClient instance;
    private final Retrofit retrofit;

    private ApiClient(Context context) {
        HttpLoggingInterceptor loggingInterceptor = new HttpLoggingInterceptor();
        loggingInterceptor.setLevel(HttpLoggingInterceptor.Level.BODY);

        OkHttpClient okHttpClient = new OkHttpClient.Builder()
                .connectTimeout(Constants.API_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .readTimeout(Constants.API_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .writeTimeout(Constants.API_TIMEOUT_SECONDS, TimeUnit.SECONDS)
                .addInterceptor(new AuthInterceptor(context))
                .addInterceptor(loggingInterceptor)
                .build();

        android.content.SharedPreferences prefs = context.getSharedPreferences(Constants.PREF_NAME, Context.MODE_PRIVATE);
        String baseUrl = prefs.getString("server_base_url", Constants.BASE_URL);
        if (!baseUrl.endsWith("/")) {
            baseUrl += "/";
        }

        retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .client(okHttpClient)
                .addConverterFactory(GsonConverterFactory.create())
                .build();
    }

    public static synchronized ApiClient getInstance(Context context) {
        if (instance == null) {
            instance = new ApiClient(context);
        }
        return instance;
    }

    public <T> T createService(Class<T> serviceClass) {
        return retrofit.create(serviceClass);
    }

    public AuthApiService getAuthApiService() {
        return createService(AuthApiService.class);
    }

    public DriverApiService getDriverApiService() {
        return createService(DriverApiService.class);
    }

    public TripApiService getTripApiService() {
        return createService(TripApiService.class);
    }

    public AlertApiService getAlertApiService() {
        return createService(AlertApiService.class);
    }
}
