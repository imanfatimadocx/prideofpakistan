-- Adds optional video banners to sponsor ads.
-- Run ONCE in phpMyAdmin (database u182799714_pride, SQL tab) before deploying this update.
ALTER TABLE `advertisements`
  ADD COLUMN `videoDesktop` VARCHAR(255) NOT NULL DEFAULT '' AFTER `imageSquare`,
  ADD COLUMN `videoMobile`  VARCHAR(255) NOT NULL DEFAULT '' AFTER `videoDesktop`;
