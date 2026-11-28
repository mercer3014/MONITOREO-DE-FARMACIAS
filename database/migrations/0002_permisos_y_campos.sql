CREATE TABLE "campo_adicional" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(60) NOT NULL,
	"etiqueta" varchar(120) NOT NULL,
	"tipo" varchar(20) NOT NULL,
	"opciones" jsonb,
	"ayuda" varchar(255),
	"visible_publico" boolean DEFAULT true NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "campo_adicional_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "permiso" (
	"id" "smallserial" PRIMARY KEY NOT NULL,
	"codigo" varchar(60) NOT NULL,
	"nombre" varchar(120) NOT NULL,
	"modulo" varchar(40) NOT NULL,
	CONSTRAINT "permiso_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "rol_permiso" (
	"rol_id" smallint NOT NULL,
	"permiso_id" smallint NOT NULL,
	CONSTRAINT "rol_permiso_rol_id_permiso_id_pk" PRIMARY KEY("rol_id","permiso_id")
);
--> statement-breakpoint
CREATE TABLE "farmacia_campo_valor" (
	"farmacia_id" uuid NOT NULL,
	"campo_id" smallint NOT NULL,
	"valor" text NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_por" uuid,
	CONSTRAINT "farmacia_campo_valor_farmacia_id_campo_id_pk" PRIMARY KEY("farmacia_id","campo_id")
);
--> statement-breakpoint
ALTER TABLE "rol" ADD COLUMN "descripcion" text;--> statement-breakpoint
ALTER TABLE "rol" ADD COLUMN "es_sistema" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "usuario" ADD COLUMN "debe_cambiar_contrasena" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "rol_permiso" ADD CONSTRAINT "rol_permiso_rol_id_rol_id_fk" FOREIGN KEY ("rol_id") REFERENCES "public"."rol"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rol_permiso" ADD CONSTRAINT "rol_permiso_permiso_id_permiso_id_fk" FOREIGN KEY ("permiso_id") REFERENCES "public"."permiso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_campo_valor" ADD CONSTRAINT "farmacia_campo_valor_farmacia_id_farmacia_id_fk" FOREIGN KEY ("farmacia_id") REFERENCES "public"."farmacia"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_campo_valor" ADD CONSTRAINT "farmacia_campo_valor_campo_id_campo_adicional_id_fk" FOREIGN KEY ("campo_id") REFERENCES "public"."campo_adicional"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "farmacia_campo_valor" ADD CONSTRAINT "farmacia_campo_valor_actualizado_por_usuario_id_fk" FOREIGN KEY ("actualizado_por") REFERENCES "public"."usuario"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ix_auditoria_usuario" ON "auditoria" USING btree ("usuario_id");