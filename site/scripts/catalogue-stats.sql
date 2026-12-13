-- GA4 daily export. Replace the table prefix with the connected property.
WITH events AS (
  SELECT DATE(TIMESTAMP_MICROS(event_timestamp)) AS day, event_name,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key='measurement_session_id') AS page_id,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key='catalogue_id') AS game,
    (SELECT value.int_value FROM UNNEST(event_params) WHERE key='repeat_play') AS repeated,
    (SELECT value.int_value FROM UNNEST(event_params) WHERE key='visible_ms') AS visible,
    (SELECT value.int_value FROM UNNEST(event_params) WHERE key='load_ms') AS latency
  FROM `PROJECT.DATASET.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d',DATE_SUB(CURRENT_DATE(),INTERVAL 8 DAY))
    AND FORMAT_DATE('%Y%m%d',CURRENT_DATE())
    AND (SELECT value.string_value FROM UNNEST(event_params) WHERE key='traffic_category')='live'
), mapped AS (
  SELECT *, COALESCE(game, IF(event_name='effective_play', MAX(IF(event_name='play_request',game,NULL))
    OVER(PARTITION BY page_id),NULL)) AS id
  FROM events WHERE page_id IS NOT NULL
)
SELECT day,id,COUNTIF(event_name='player_loading') AS loads,
  COUNTIF(event_name='player_ready') AS ready,
  SUM(IF(event_name='player_ready',latency,NULL)) AS loadMs,
  COUNTIF(event_name='play_request') AS requests,
  COUNTIF(event_name='play_request' AND repeated=1) AS repeats,
  COUNTIF(event_name='favorite_add') AS saves,
  COUNTIF(event_name='player_exit') AS exits,
  SUM(visible) AS visibleMs,
  COUNT(DISTINCT IF(event_name='play_request' AND id='glass-twist',page_id,NULL)) AS measured,
  COUNTIF(event_name='effective_play') AS effective
FROM mapped
WHERE id IS NOT NULL AND day BETWEEN DATE_SUB(CURRENT_DATE(),INTERVAL 7 DAY) AND DATE_SUB(CURRENT_DATE(),INTERVAL 1 DAY)
GROUP BY day,id
