ALTER POLICY "Reveal comments visible with their goal" ON public.reveal_comments USING (
  user_id = (SELECT auth.uid())
  OR goal_id IN (SELECT g.id FROM public.goals g)
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
);
ALTER POLICY "Daily reactions visible with their post" ON public.daily_reactions USING (
  user_id = (SELECT auth.uid())
  OR post_id IN (SELECT dp.id FROM public.daily_posts dp)
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role))
);