UPDATE "Node"
SET
    "data" = jsonb_set(
        "data",
        '{model}',
        to_jsonb(
            CASE
                WHEN "data"->>'model' = 'gemini-2.5-pro'
                    THEN 'gemini-3.6-flash'
                ELSE 'gemini-3.5-flash-lite'
            END
        ),
        true
    ),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE
    "type" = 'AI_TEXT_GENERATION'
    AND "data"->>'model' IN (
        'gemini-2.5-flash',
        'gemini-2.5-pro',
        'gemini-2.5-flash-lite'
    );
