-- Event Planner · esquema de Supabase
-- Pegar completo en Supabase > SQL Editor > Run. Se puede ejecutar más de una vez sin perder datos.

begin;

-- ---------------------------------------------------------------- Tablas
-- user_id identifica a la dueña de cada dato y es la base de las políticas RLS.
-- "on delete restrict" impide borrar por accidente una cuenta que todavía tiene información.

create table if not exists public.clientes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete restrict,
  nombre      text not null check (btrim(nombre) <> '' and length(nombre) <= 200),
  telefono    text check (telefono is null or telefono ~ '\d'),
  email       text check (email is null or email like '%_@_%'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.eventos (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid() references auth.users (id) on delete restrict,
  cliente_id          uuid,
  nombre              text not null check (btrim(nombre) <> '' and length(nombre) <= 200),
  fecha               date not null,
  hora_inicio         time,
  hora_fin            time,
  tipo                text,
  salon               text,
  direccion           text,
  espacio             text check (espacio in ('interior', 'exterior', 'mixto')),
  tematica            text,
  colores             text,
  estilo              text,
  flores              text,
  iluminacion         text,
  elementos           text,
  observaciones       text,
  presupuesto_total   numeric(12, 2) not null default 0 check (presupuesto_total >= 0),
  sena                numeric(12, 2) not null default 0 check (sena >= 0),
  estado_presupuesto  text not null default 'sin_enviar'
                      check (estado_presupuesto in ('sin_enviar', 'enviado', 'aprobado', 'senado', 'pagado', 'rechazado')),
  saldo_pendiente     numeric(12, 2) generated always as
                      (case when estado_presupuesto = 'pagado' then 0 else presupuesto_total - sena end) stored,
  -- 'bloqueado' representa una fecha no disponible, sin cliente ni celebración.
  estado              text not null default 'pendiente'
                      check (estado in ('pendiente', 'confirmado', 'realizado', 'cancelado', 'bloqueado')),
  proxima_reunion     timestamp,
  notas               text,
  version             integer not null default 1,  -- detecta ediciones simultáneas
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (id, user_id),
  constraint eventos_sena_valida check (sena <= presupuesto_total),
  constraint eventos_con_cliente check (estado = 'bloqueado' or cliente_id is not null),
  -- La clave compuesta garantiza que el cliente pertenezca a la misma cuenta.
  constraint eventos_cliente_fk foreign key (cliente_id, user_id) references public.clientes (id, user_id)
);

create table if not exists public.historial_eventos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete restrict,
  evento_id    uuid not null,
  fecha        timestamptz not null default clock_timestamp(),
  tipo         text not null check (tipo in ('creacion', 'cambio', 'nota')),
  descripcion  text not null,
  contenido    jsonb not null default '{}'::jsonb,
  constraint historial_evento_fk foreign key (evento_id, user_id) references public.eventos (id, user_id) on delete cascade
);

-- ---------------------------------------------------------------- Índices y duplicados
create unique index if not exists clientes_email_unico on public.clientes (user_id, lower(btrim(email))) where email is not null;
create unique index if not exists clientes_telefono_unico on public.clientes (user_id, regexp_replace(telefono, '\D', '', 'g')) where telefono is not null;
create unique index if not exists eventos_un_bloqueo_por_dia on public.eventos (user_id, fecha) where estado = 'bloqueado';
create unique index if not exists eventos_sin_duplicados on public.eventos (user_id, fecha, lower(btrim(nombre))) where estado not in ('cancelado', 'bloqueado');
create index if not exists eventos_por_cliente on public.eventos (cliente_id, user_id);
create index if not exists historial_por_evento on public.historial_eventos (evento_id, user_id, fecha desc);

-- ---------------------------------------------------------------- Actualización automática
create or replace function public.marcar_actualizacion() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_table_name = 'eventos' then
    new.version := old.version + 1;
  end if;
  return new;
end $$;

drop trigger if exists clientes_actualizacion on public.clientes;
create trigger clientes_actualizacion before update on public.clientes for each row execute function public.marcar_actualizacion();
drop trigger if exists eventos_actualizacion on public.eventos;
create trigger eventos_actualizacion before update on public.eventos for each row execute function public.marcar_actualizacion();

-- ---------------------------------------------------------------- Historial automático
-- Lo escribe la base, no la pantalla: ningún cambio puede quedar sin registrar.
create or replace function public.registrar_historial() returns trigger
language plpgsql set search_path = '' as $$
declare
  antes    jsonb;
  despues  jsonb := to_jsonb(new);
  cambios  jsonb := '{}'::jsonb;
  campo    text;
begin
  if new.estado = 'bloqueado' then
    return null;
  end if;
  if tg_op = 'INSERT' then
    insert into public.historial_eventos (user_id, evento_id, tipo, descripcion) values (new.user_id, new.id, 'creacion', 'Evento creado');
    return null;
  end if;

  antes := to_jsonb(old);
  for campo in select jsonb_object_keys(despues) loop
    continue when campo in ('id', 'user_id', 'version', 'created_at', 'updated_at', 'saldo_pendiente');
    if antes -> campo is distinct from despues -> campo then
      if campo = 'cliente_id' then
        cambios := cambios || jsonb_build_object('cliente', jsonb_build_object(
          'antes', (select nombre from public.clientes where id = old.cliente_id),
          'despues', (select nombre from public.clientes where id = new.cliente_id)));
      else
        cambios := cambios || jsonb_build_object(campo, jsonb_build_object('antes', antes -> campo, 'despues', despues -> campo));
      end if;
    end if;
  end loop;

  if cambios <> '{}'::jsonb then
    insert into public.historial_eventos (user_id, evento_id, tipo, descripcion, contenido)
    values (new.user_id, new.id, 'cambio',
      case when cambios ? 'estado' then 'Cambio de estado' when cambios ? 'fecha' then 'Cambio de fecha' else 'Datos actualizados' end,
      cambios);
  end if;
  return null;
end $$;

drop trigger if exists eventos_historial on public.eventos;
create trigger eventos_historial after insert or update on public.eventos for each row execute function public.registrar_historial();

-- ---------------------------------------------------------------- Guardado en una sola operación
-- Guarda cliente y evento juntos: o se guardan los dos o ninguno.
-- Corre con los permisos de quien llama, así que RLS se aplica igual.
create or replace function public.guardar_evento(p_evento jsonb, p_cliente jsonb default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v    public.eventos := jsonb_populate_record(null::public.eventos, p_evento);
  cli  public.clientes := jsonb_populate_record(null::public.clientes, p_cliente);
  res  uuid;
begin
  if p_cliente is not null and jsonb_typeof(p_cliente) = 'object' then
    if cli.id is null then
      insert into public.clientes (nombre, telefono, email) values (cli.nombre, cli.telefono, cli.email) returning id into v.cliente_id;
    else
      update public.clientes set nombre = cli.nombre, telefono = cli.telefono, email = cli.email where id = cli.id returning id into v.cliente_id;
      if not found then raise exception 'NO_ENCONTRADO'; end if;
    end if;
  end if;

  if v.id is null then
    insert into public.eventos (cliente_id, nombre, fecha, hora_inicio, hora_fin, tipo, salon, direccion, espacio, tematica, colores, estilo,
      flores, iluminacion, elementos, observaciones, presupuesto_total, sena, estado_presupuesto, estado, proxima_reunion, notas)
    values (v.cliente_id, v.nombre, v.fecha, v.hora_inicio, v.hora_fin, v.tipo, v.salon, v.direccion, v.espacio, v.tematica, v.colores, v.estilo,
      v.flores, v.iluminacion, v.elementos, v.observaciones, coalesce(v.presupuesto_total, 0), coalesce(v.sena, 0),
      coalesce(v.estado_presupuesto, 'sin_enviar'), coalesce(v.estado, 'pendiente'), v.proxima_reunion, v.notas)
    returning id into res;
    return res;
  end if;

  update public.eventos set
    cliente_id = v.cliente_id, nombre = v.nombre, fecha = v.fecha, hora_inicio = v.hora_inicio, hora_fin = v.hora_fin, tipo = v.tipo,
    salon = v.salon, direccion = v.direccion, espacio = v.espacio, tematica = v.tematica, colores = v.colores, estilo = v.estilo,
    flores = v.flores, iluminacion = v.iluminacion, elementos = v.elementos, observaciones = v.observaciones,
    presupuesto_total = coalesce(v.presupuesto_total, 0), sena = coalesce(v.sena, 0),
    estado_presupuesto = v.estado_presupuesto, estado = v.estado, proxima_reunion = v.proxima_reunion, notas = v.notas
  where id = v.id and version = v.version
  returning id into res;

  if res is null then
    if exists (select 1 from public.eventos where id = v.id) then raise exception 'CONFLICTO'; end if;
    raise exception 'NO_ENCONTRADO';
  end if;
  return res;
end $$;

-- ---------------------------------------------------------------- Seguridad (RLS)
alter table public.clientes enable row level security;
alter table public.eventos enable row level security;
alter table public.historial_eventos enable row level security;

drop policy if exists "clientes propios" on public.clientes;
create policy "clientes propios" on public.clientes for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "eventos propios" on public.eventos;
create policy "eventos propios" on public.eventos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- El historial se puede leer y ampliar, pero no editar ni borrar por separado.
drop policy if exists "leer historial propio" on public.historial_eventos;
create policy "leer historial propio" on public.historial_eventos for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "ampliar historial propio" on public.historial_eventos;
create policy "ampliar historial propio" on public.historial_eventos for insert to authenticated with check ((select auth.uid()) = user_id);

revoke all on public.clientes, public.eventos, public.historial_eventos from anon, authenticated;
grant select, insert, update, delete on public.clientes, public.eventos to authenticated;
grant select, insert on public.historial_eventos to authenticated;
revoke all on function public.guardar_evento(jsonb, jsonb) from public, anon;
grant execute on function public.guardar_evento(jsonb, jsonb) to authenticated;

commit;
