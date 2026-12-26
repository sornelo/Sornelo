UPDATE users AS u
LEFT JOIN (
  SELECT h.user_id,
         SUM(CASE
           WHEN (h.kind = 'good' AND l.status = 'done') OR (h.kind = 'bad' AND l.status = 'avoided') THEN h.weight
           WHEN (h.kind = 'good' AND l.status = 'partial') OR (h.kind = 'bad' AND l.status = 'slipped') THEN ROUND(h.weight / 2)
           ELSE 0
         END) AS earned_xp
  FROM personal_habit_logs AS l
  INNER JOIN personal_habits AS h ON h.id = l.habit_id AND h.user_id = l.user_id
  GROUP BY h.user_id
) AS personal_xp ON personal_xp.user_id = u.id
SET u.experience_points = u.experience_points + COALESCE(personal_xp.earned_xp, 0);
