-- Faz 3.6: Salon bağlamı (bugünün tarihi, salon bilgisi) sistem istemine
-- değil, konuşma içi `role: "system"` mesajı olarak eklenir — sistem istemi
-- sabit kalır ve prompt önbelleği bozulmaz. Bu mesajlar da geçmişin parçası
-- olarak saklanır (geçmiş yalnız sona eklenir, hiç silinmez).
alter table public.ai_messages drop constraint ai_messages_role_check;
alter table public.ai_messages add constraint ai_messages_role_check check (role in ('user', 'assistant', 'system'));
