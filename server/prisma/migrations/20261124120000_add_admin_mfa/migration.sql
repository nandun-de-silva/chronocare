-- CC-91: administrator second factor (CC-30 4.8).
ALTER TABLE `User`
    ADD COLUMN `mfaSecretEncrypted` VARCHAR(255) NULL,
    ADD COLUMN `mfaEnabledAt` DATETIME(3) NULL,
    ADD COLUMN `mfaLastUsedStep` INTEGER NULL,
    ADD COLUMN `mfaFailedCount` INTEGER NOT NULL DEFAULT 0;

ALTER TABLE `AccountToken`
    MODIFY `purpose` ENUM('EMAIL_VERIFICATION', 'PASSWORD_RESET', 'ACCOUNT_SETUP', 'MFA_CHALLENGE') NOT NULL;

CREATE TABLE `MfaRecoveryCode` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` INTEGER NOT NULL,
    `codeHash` VARCHAR(255) NOT NULL,
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `MfaRecoveryCode_codeHash_key`(`codeHash`),
    INDEX `MfaRecoveryCode_userId_usedAt_idx`(`userId`, `usedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `MfaRecoveryCode`
    ADD CONSTRAINT `MfaRecoveryCode_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
