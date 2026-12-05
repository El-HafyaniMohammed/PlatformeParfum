package com.authapp.exception;

/**
 * Exception métier retournant une erreur 400 claire (stock insuffisant, transition invalide, etc.).
 */
public class BusinessRuleException extends RuntimeException {

    public BusinessRuleException(String message) {
        super(message);
    }
}
