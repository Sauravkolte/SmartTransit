package com.smarttransit.driver.ui.auth;

import android.app.Application;
import androidx.annotation.NonNull;
import androidx.lifecycle.AndroidViewModel;
import androidx.lifecycle.LiveData;
import androidx.lifecycle.MediatorLiveData;

import com.smarttransit.driver.data.model.AuthResponse;
import com.smarttransit.driver.data.repository.AuthRepository;
import com.smarttransit.driver.util.Resource;

public class AuthViewModel extends AndroidViewModel {

    private final AuthRepository authRepository;
    private final MediatorLiveData<Resource<AuthResponse>> loginResult = new MediatorLiveData<>();

    public AuthViewModel(@NonNull Application application) {
        super(application);
        this.authRepository = new AuthRepository(application);
    }

    public LiveData<Resource<AuthResponse>> getLoginResult() {
        return loginResult;
    }

    public void login(String email, String password) {
        if (email == null || email.trim().isEmpty()) {
            loginResult.setValue(Resource.error("Please enter email address", null));
            return;
        }
        if (password == null || password.trim().isEmpty()) {
            loginResult.setValue(Resource.error("Please enter password", null));
            return;
        }

        LiveData<Resource<AuthResponse>> source = authRepository.login(email.trim(), password.trim());
        loginResult.addSource(source, resource -> {
            loginResult.setValue(resource);
            if (resource.status != Resource.Status.LOADING) {
                loginResult.removeSource(source);
            }
        });
    }

    public boolean isLoggedIn() {
        return authRepository.isLoggedIn();
    }
}
