CREATE SEQUENCE "public"."farmacia_codigo_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "caracteristica" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(60) NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"descripcion" text,
	"activa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "caracteristica_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "departamento" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"nombre" varchar(80) NOT NULL,
	CONSTRAINT "departamento_nombre_unique" UNIQUE("nombre")
);
--> statement-breakpoint
CREATE TABLE "estado_farmacia" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(40) NOT NULL,
	"nombre" varchar(80) NOT NULL,
	CONSTRAINT "estado_farmacia_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "fuente_ubicacion" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(40) NOT NULL,
	"nombre" varchar(80) NOT NULL,
	CONSTRAINT "fuente_ubicacion_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "municipio" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"departamento_id" smallint NOT NULL,
	"nombre" varchar(120) NOT NULL,
	CONSTRAINT "uq_municipio_departamento_nombre" UNIQUE("departamento_id","nombre")
);
--> statement-breakpoint
CREATE TABLE "nivel_riesgo" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(40) NOT NULL,
	"nombre" varchar(80) NOT NULL,
	"color_hex" varchar(7) NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "nivel_riesgo_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "rol" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(40) NOT NULL,
	"nombre" varchar(80) NOT NULL,
	CONSTRAINT "rol_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "auditoria" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"usuario_id" uuid,
	"accion" varchar(60) NOT NULL,
	"entidad" varchar(60) NOT NULL,
	"entidad_id" varchar(64),
	"datos" jsonb,
	"ip" "inet",
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"usuario_id" uuid NOT NULL,
	"refresh_hash" varchar(128) NOT NULL,
	"agente_usuario" varchar(300),
	"ip" "inet",
	"expira_en" timestamp with time zone NOT NULL,
	"revocada_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sesion_refresh_hash_unique" UNIQUE("refresh_hash")
);
--> statement-breakpoint
CREATE TABLE "usuario" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"correo" varchar(160) NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"contrasena_hash" text NOT NULL,
	"rol_id" smallint NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"intentos_fallidos" smallint DEFAULT 0 NOT NULL,
	"bloqueado_hasta" timestamp with time zone,
	"ultimo_acceso_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "farmacia" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"codigo" varchar(20) DEFAULT ('F-' || lpad(nextval('farmacia_codigo_seq')::text, 3, '0')) NOT NULL,
	"nombre" varchar(160),
	"direccion" varchar(255),
	"latitud" numeric(10, 7) NOT NULL,
	"longitud" numeric(10, 7) NOT NULL,
	"ubicacion" "geography" GENERATED ALWAYS AS ((ST_SetSRID(ST_MakePoint(longitud::double precision, latitud::double precision), 4326))::geography) STORED,
	"municipio_id" smallint,
	"estado_id" smallint NOT NULL,
	"fuente_id" smallint NOT NULL,
	"nivel_riesgo_id" smallint,
	"enlace_original" text,
	"importacion_id" uuid,
	"reportado_en" timestamp with time zone,
	"creado_por" uuid,
	"actualizado_por" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"eliminado_en" timestamp with time zone,
	CONSTRAINT "farmacia_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "farmacia_caracteristica" (
	"farmacia_id" uuid NOT NULL,
	"caracteristica_id" smallint NOT NULL,
	"valor" boolean,
	"registrado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"registrado_por" uuid,
	CONSTRAINT "farmacia_caracteristica_farmacia_id_caracteristica_id_pk" PRIMARY KEY("farmacia_id","caracteristica_id")
);
--> statement-breakpoint
CREATE TABLE "foto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"farmacia_id" uuid NOT NULL,
	"ruta" varchar(400) NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "foto_sha256_unique" UNIQUE("sha256")
);
--> statement-breakpoint
CREATE TABLE "importacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"archivo" varchar(255) NOT NULL,
	"sha256" varchar(64) NOT NULL,
	"total_registros" integer DEFAULT 0 NOT NULL,
	"usuario_id" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "importacion_sha256_unique" UNIQUE("sha256")
);
--> statement-breakpoint
CREATE TABLE "observacion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"farmacia_id" uuid NOT NULL,
	"texto" text NOT NULL,
	"usuario_id" uuid,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "municipio" ADD CONSTRAINT "municipio_departamento_id_departamento_id_fk" FOREIGN KEY ("departamento_id") REFERENCES "public"."departamento"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auditoria" ADD CONSTRAINT "auditoria_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesion" ADD CONSTRAINT "sesion_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_rol_id_rol_id_fk" FOREIGN KEY ("rol_id") REFERENCES "public"."rol"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_municipio_id_municipio_id_fk" FOREIGN KEY ("municipio_id") REFERENCES "public"."municipio"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_estado_id_estado_farmacia_id_fk" FOREIGN KEY ("estado_id") REFERENCES "public"."estado_farmacia"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_fuente_id_fuente_ubicacion_id_fk" FOREIGN KEY ("fuente_id") REFERENCES "public"."fuente_ubicacion"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_nivel_riesgo_id_nivel_riesgo_id_fk" FOREIGN KEY ("nivel_riesgo_id") REFERENCES "public"."nivel_riesgo"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_importacion_id_importacion_id_fk" FOREIGN KEY ("importacion_id") REFERENCES "public"."importacion"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_creado_por_usuario_id_fk" FOREIGN KEY ("creado_por") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia" ADD CONSTRAINT "farmacia_actualizado_por_usuario_id_fk" FOREIGN KEY ("actualizado_por") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_caracteristica" ADD CONSTRAINT "farmacia_caracteristica_farmacia_id_farmacia_id_fk" FOREIGN KEY ("farmacia_id") REFERENCES "public"."farmacia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_caracteristica" ADD CONSTRAINT "farmacia_caracteristica_caracteristica_id_caracteristica_id_fk" FOREIGN KEY ("caracteristica_id") REFERENCES "public"."caracteristica"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_caracteristica" ADD CONSTRAINT "farmacia_caracteristica_registrado_por_usuario_id_fk" FOREIGN KEY ("registrado_por") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "foto" ADD CONSTRAINT "foto_farmacia_id_farmacia_id_fk" FOREIGN KEY ("farmacia_id") REFERENCES "public"."farmacia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "importacion" ADD CONSTRAINT "importacion_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observacion" ADD CONSTRAINT "observacion_farmacia_id_farmacia_id_fk" FOREIGN KEY ("farmacia_id") REFERENCES "public"."farmacia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "observacion" ADD CONSTRAINT "observacion_usuario_id_usuario_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_auditoria_entidad" ON "auditoria" USING btree ("entidad","entidad_id");--> statement-breakpoint
CREATE INDEX "ix_auditoria_creado" ON "auditoria" USING btree ("creado_en");--> statement-breakpoint
CREATE INDEX "ix_sesion_usuario" ON "sesion" USING btree ("usuario_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_usuario_correo" ON "usuario" USING btree (lower("correo"));--> statement-breakpoint
CREATE INDEX "ix_farmacia_ubicacion" ON "farmacia" USING gist ("ubicacion");--> statement-breakpoint
CREATE INDEX "ix_farmacia_estado" ON "farmacia" USING btree ("estado_id");--> statement-breakpoint
CREATE INDEX "ix_farmacia_nivel_riesgo" ON "farmacia" USING btree ("nivel_riesgo_id");--> statement-breakpoint
CREATE INDEX "ix_farmacia_nombre_trgm" ON "farmacia" USING gin (lower("nombre") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "ix_foto_farmacia" ON "foto" USING btree ("farmacia_id");--> statement-breakpoint
CREATE INDEX "ix_observacion_farmacia" ON "observacion" USING btree ("farmacia_id");