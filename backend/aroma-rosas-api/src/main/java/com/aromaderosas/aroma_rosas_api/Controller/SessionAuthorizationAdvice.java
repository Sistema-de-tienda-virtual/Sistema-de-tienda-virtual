package com.aromaderosas.aroma_rosas_api.Controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.aromaderosas.aroma_rosas_api.Controller.SessionAuthorization.ForbiddenException;
import com.aromaderosas.aroma_rosas_api.Controller.SessionAuthorization.UnauthenticatedException;
import com.aromaderosas.aroma_rosas_api.DTO.ApiErrorResponse;

@RestControllerAdvice
public class SessionAuthorizationAdvice {
    @ExceptionHandler(UnauthenticatedException.class)
    ResponseEntity<ApiErrorResponse> unauthenticated() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                new ApiErrorResponse("UNAUTHENTICATED", "Inicia sesión para consultar este recurso.", Map.of()));
    }

    @ExceptionHandler(ForbiddenException.class)
    ResponseEntity<ApiErrorResponse> forbidden() {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(
                new ApiErrorResponse("FORBIDDEN", "Tu rol no tiene permiso para consultar este recurso.", Map.of()));
    }
}
