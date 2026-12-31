-- New stores start with an empty homepage. Remove the original demo slides.
DELETE FROM home_banners WHERE id IN ('b1', 'b2', 'b3');
