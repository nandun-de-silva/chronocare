-- CC-93: patient account closure (UC-49, CC-30 section 6).
ALTER TABLE `User`
    ADD COLUMN `closureRequestedAt` DATETIME(3) NULL,
    ADD COLUMN `closedAt` DATETIME(3) NULL;

CREATE INDEX `User_closureRequestedAt_closedAt_idx` ON `User`(`closureRequestedAt`, `closedAt`);
