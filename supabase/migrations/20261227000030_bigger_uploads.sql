-- Más espacio por archivo: fotos de celular en navegadores que no generan WebP llegaban pesadas
-- y se rechazaban (p. ej., al publicar 2 fotos solo pasaba 1).
update storage.buckets set file_size_limit = 10485760 where id in ('post-images', 'comment-images', 'announcement-images', 'meeting-photos', 'letters');
update storage.buckets set file_size_limit = 4194304 where id = 'avatars';
update storage.buckets set file_size_limit = 2097152 where id = 'book-covers';
