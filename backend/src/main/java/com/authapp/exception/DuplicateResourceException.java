package com.authapp.exception;

/**
 * Exception levée lorsqu'un email ou un nom d'utilisateur existe déjà.
 */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}
