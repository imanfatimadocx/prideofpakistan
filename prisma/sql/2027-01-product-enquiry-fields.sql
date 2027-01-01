-- Extra fields on product enquiries. Run once in phpMyAdmin BEFORE deploying.
ALTER TABLE product_inquiries
  ADD COLUMN phone VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN address VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN buyerType VARCHAR(30) NOT NULL DEFAULT '';
