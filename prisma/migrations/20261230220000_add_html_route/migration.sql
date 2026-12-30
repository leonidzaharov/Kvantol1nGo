-- Привязываем к конкретному курсу. Если он ещё не создан или есть
-- тёзки, оставляем награду выключенной до выбора курса.
INSERT INTO "Achievement" (
  "code", "title", "description", "icon", "metric", "rarity",
  "categoryId", "targetValue", "rewardCurrency", "sortOrder", "isActive"
)
SELECT 'HTML_ROUTE', 'Мастер разметки', 'Пройди все уроки курса HTML.', '⌨️',
       'category_completed', 'epic',
       CASE WHEN count(*) = 1 THEN min("id") END, 1, 8, 115, count(*) = 1
FROM "Category"
WHERE lower(trim("name")) = 'html'
ON CONFLICT ("code") DO NOTHING;
