
DROP POLICY IF EXISTS "Authenticated users can receive broadcasts" ON realtime.messages;
DROP POLICY IF EXISTS "Authenticated can read messages" ON realtime.messages;
DROP POLICY IF EXISTS "authenticated can receive" ON realtime.messages;

CREATE POLICY "Users can only read their own realtime topics"
ON realtime.messages FOR SELECT
TO authenticated
USING (
  realtime.topic() = ('user:' || (auth.uid())::text)
  OR realtime.topic() LIKE 'public:%'
);
