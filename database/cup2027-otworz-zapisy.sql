-- Otwiera zapisy do Mistrzostw. Dziala tylko wtedy, gdy zapisy jeszcze sie nie zaczely.
-- To samo robi przycisk "Otworz zapisy" na /cup po zalogowaniu na konto administratora.
UPDATE cup27.event SET phase = 'open' WHERE id = 1 AND phase = 'draft';
SELECT phase FROM cup27.event;
