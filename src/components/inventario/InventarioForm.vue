<template>
  <component :is="embedded ? 'div' : AdminPageWrapper" v-bind="wrapperAttrs">
    <component :is="embedded ? 'div' : GlassCard" v-bind="cardAttrs">
      <div v-if="!embedded" class="row items-center justify-between q-mb-md">
        <div class="text-h5 text-weight-bolder text-teal-10 font-outfit">
          {{ pageTitle }}
        </div>
      </div>

      <div v-if="loading" class="row flex-center q-pa-xl">
        <q-spinner color="teal-9" size="40px" />
      </div>

      <q-form v-else ref="formRef" class="q-gutter-y-md" @submit.prevent="onSubmit">
        <div class="form-actions row justify-end q-mb-md q-gutter-x-sm">
          <q-btn
            v-if="isEditMode"
            outline
            no-caps
            color="teal-9"
            class="elegant-btn"
            icon="picture_as_pdf"
            :label="t('inventario.pdf.button')"
            :loading="generatingPdf"
            :disable="saving"
            @click="onGeneratePdf"
          >
            <q-tooltip>{{ t('inventario.pdf.tooltip') }}</q-tooltip>
          </q-btn>
          <q-btn
            v-if="isEditMode && canDuplicate"
            outline
            no-caps
            color="teal-9"
            class="elegant-btn"
            icon="content_copy"
            :label="t('inventario.duplicar.button')"
            :disable="saving"
            @click="duplicarVisible = true"
          >
            <q-tooltip>{{ t('inventario.duplicar.tooltip') }}</q-tooltip>
          </q-btn>
          <q-btn
            flat
            no-caps
            color="grey-7"
            :label="t('common.cancel')"
            :disable="saving"
            @click="goToList"
          />
          <q-btn
            unelevated
            no-caps
            color="primary"
            class="elegant-btn px-lg"
            type="submit"
            :label="t('common.save')"
            :loading="saving"
            :disable="requiredOptionsLoading"
          />
        </div>

        <div class="row q-col-gutter-md items-stretch">
          <!-- Imagen -->
          <div class="col-12 col-md-auto">
            <section class="form-section full-height">
              <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
                {{ t('inventario.form.sections.imagen') }}
              </div>
              <div class="row items-center q-col-gutter-x-md q-col-gutter-y-xs">
                <div class="col-12">
                  <q-img
                    v-if="imagePreviewUrl"
                    :src="imagePreviewUrl"
                    fit="contain"
                    class="rounded-borders"
                    style="width: 200px; height: 150px"
                  />
                  <div
                    v-else
                    class="flex flex-center rounded-borders text-grey-7 bg-grey-2"
                    style="width: 200px; height: 150px"
                  >
                    {{ t('inventario.form.image.none') }}
                  </div>
                </div>
                <div class="col-12">
                  <input
                    ref="fileInputRef"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    class="hidden"
                    @change="onFileSelected"
                  />
                  <div class="q-gutter-x-sm">
                    <q-btn
                      outline
                      no-caps
                      color="primary"
                      icon="image"
                      class="elegant-btn"
                      :label="
                        imagePreviewUrl
                          ? t('inventario.form.image.replace')
                          : t('inventario.form.image.pick')
                      "
                      :loading="uploadingImage"
                      @click="fileInputRef?.click()"
                    />
                    <q-btn
                      v-if="pendingImage"
                      flat
                      no-caps
                      color="grey-7"
                      :label="t('inventario.form.image.remove')"
                      @click="clearPendingImage"
                    />
                  </div>
                  <div v-if="!isEditMode" class="text-caption text-grey-7 q-mt-sm">
                    {{ t('inventario.form.image.pendingHint') }}
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Datos generales -->
          <div class="col-12 col-md">
            <section class="form-section form-section--general full-height">
              <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
                {{ t('inventario.form.sections.general') }}
              </div>
              <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
                <div class="col-12 col-sm-6">
                  <q-input
                    v-model="form.nombre"
                    outlined
                    dense
                    hide-bottom-space
                    class="elegant-input"
                    :label="t('inventario.form.labels.nombre') + ' *'"
                    :rules="nombreRules"
                    lazy-rules
                    :error="!!serverErrors.nombre"
                    :error-message="serverErrors.nombre"
                    @update:model-value="clearServerError('nombre')"
                  />
                </div>
                <div class="col-12 col-sm-6 col-md-3">
                  <q-input
                    v-model="form.referencia"
                    outlined
                    dense
                    hide-bottom-space
                    class="elegant-input"
                    :label="t('inventario.form.labels.referencia')"
                    :rules="maxLengthRules(20)"
                    lazy-rules
                    :error="!!serverErrors.referencia"
                    :error-message="serverErrors.referencia"
                    @update:model-value="clearServerError('referencia')"
                  />
                </div>
                <div class="col-12 col-sm-6 col-md-3">
                  <q-input
                    v-model="form.nSerie"
                    outlined
                    dense
                    hide-bottom-space
                    class="elegant-input"
                    :label="t('inventario.form.labels.nSerie')"
                    :rules="maxLengthRules(45)"
                    lazy-rules
                    :error="!!serverErrors.nSerie"
                    :error-message="serverErrors.nSerie"
                    @update:model-value="clearServerError('nSerie')"
                  />
                </div>
                <div class="col-12">
                  <q-input
                    v-model="form.descripcion"
                    outlined
                    dense
                    hide-bottom-space
                    class="elegant-input"
                    :label="t('inventario.form.labels.descripcion')"
                    :rules="maxLengthRules(250)"
                    lazy-rules
                    :error="!!serverErrors.descripcion"
                    :error-message="serverErrors.descripcion"
                    @update:model-value="clearServerError('descripcion')"
                  />
                </div>
                <div class="col-12 col-sm-6 col-md-3">
                  <q-select
                    v-model="form.categoriaId"
                    outlined
                    dense
                    hide-bottom-space
                    use-input
                    hide-selected
                    fill-input
                    input-debounce="0"
                    emit-value
                    map-options
                    option-value="id"
                    option-label="label"
                    class="elegant-input"
                    :options="categoriaSelect.shown.value"
                    :loading="optionsLoading.categoria"
                    :label="t('inventario.form.labels.categoria') + ' *'"
                    :rules="[requiredRule]"
                    lazy-rules
                    :error="!!serverErrors.categoriaId"
                    :error-message="serverErrors.categoriaId"
                    @filter="categoriaSelect.onFilter"
                    @update:model-value="onCategoriaChange"
                  />
                </div>
                <div class="col-12 col-sm-6 col-md-3">
                  <q-select
                    v-model="form.subcategoriaId"
                    outlined
                    dense
                    hide-bottom-space
                    clearable
                    use-input
                    hide-selected
                    fill-input
                    input-debounce="0"
                    emit-value
                    map-options
                    option-value="id"
                    option-label="label"
                    class="elegant-input"
                    :disable="!form.categoriaId"
                    :options="subcategoriaSelect.shown.value"
                    :loading="optionsLoading.subcategoria"
                    :label="t('inventario.form.labels.subcategoria')"
                    :error="!!serverErrors.subcategoriaId"
                    :error-message="serverErrors.subcategoriaId"
                    @filter="subcategoriaSelect.onFilter"
                    @update:model-value="clearServerError('subcategoriaId')"
                  />
                </div>
                <div class="col-12 col-sm-6 col-md-3">
                  <q-select
                    v-model="form.estadoId"
                    outlined
                    dense
                    hide-bottom-space
                    emit-value
                    map-options
                    option-value="id"
                    option-label="label"
                    class="elegant-input"
                    :options="estadoOptions"
                    :loading="optionsLoading.estado"
                    :label="t('inventario.form.labels.estado')"
                    :error="!!serverErrors.estadoId"
                    :error-message="serverErrors.estadoId"
                    @update:model-value="clearServerError('estadoId')"
                  />
                </div>
                <div class="col-12">
                  <q-input
                    v-model="form.comentario"
                    outlined
                    dense
                    hide-bottom-space
                    class="elegant-input"
                    :label="t('inventario.form.labels.comentario')"
                    :rules="maxLengthRules(255)"
                    lazy-rules
                    :error="!!serverErrors.comentario"
                    :error-message="serverErrors.comentario"
                    @update:model-value="clearServerError('comentario')"
                  />
                </div>
              </div>
            </section>
          </div>
        </div>

        <!-- Ubicación y proveedor -->
        <section class="form-section">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.ubicacion') }}
          </div>
          <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.delegacionId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="delegacionSelect.shown.value"
                :loading="optionsLoading.delegacion"
                :label="t('inventario.form.labels.delegacion')"
                :error="!!serverErrors.delegacionId"
                :error-message="serverErrors.delegacionId"
                @filter="delegacionSelect.onFilter"
                @update:model-value="onDelegacionChange"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.ubicacionId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :disable="!form.delegacionId"
                :options="ubicacionSelect.shown.value"
                :loading="optionsLoading.ubicacion"
                :label="t('inventario.form.labels.ubicacion')"
                :error="!!serverErrors.ubicacionId"
                :error-message="serverErrors.ubicacionId"
                @filter="ubicacionSelect.onFilter"
                @update:model-value="clearServerError('ubicacionId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.departamentoId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="departamentoSelect.shown.value"
                :loading="optionsLoading.departamento"
                :label="t('inventario.form.labels.departamento')"
                :error="!!serverErrors.departamentoId"
                :error-message="serverErrors.departamentoId"
                @filter="departamentoSelect.onFilter"
                @update:model-value="clearServerError('departamentoId')"
              />
            </div>
            <div class="col-12">
              <q-input
                v-model="form.localizacion"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.localizacion')"
                :rules="maxLengthRules(255)"
                lazy-rules
                :error="!!serverErrors.localizacion"
                :error-message="serverErrors.localizacion"
                @update:model-value="clearServerError('localizacion')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.proveedorId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="proveedorSelect.shown.value"
                :loading="optionsLoading.proveedor"
                :label="t('inventario.form.labels.proveedor')"
                :error="!!serverErrors.proveedorId"
                :error-message="serverErrors.proveedorId"
                @filter="proveedorSelect.onFilter"
                @update:model-value="clearServerError('proveedorId')"
              />
            </div>
          </div>
        </section>

        <!-- Fechas y baja -->
        <section class="form-section">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.fechas') }}
          </div>
          <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.fechaAlta"
                outlined
                dense
                hide-bottom-space
                type="date"
                stack-label
                class="elegant-input"
                :label="t('inventario.form.labels.fechaAlta')"
                :error="!!serverErrors.fechaAlta"
                :error-message="serverErrors.fechaAlta"
                @update:model-value="clearServerError('fechaAlta')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.fechaBaja"
                outlined
                dense
                hide-bottom-space
                type="date"
                stack-label
                class="elegant-input"
                :label="t('inventario.form.labels.fechaBaja')"
                :error="!!serverErrors.fechaBaja"
                :error-message="serverErrors.fechaBaja"
                @update:model-value="clearServerError('fechaBaja')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.motivoBaja"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.motivoBaja')"
                :rules="maxLengthRules(255)"
                lazy-rules
                :error="!!serverErrors.motivoBaja"
                :error-message="serverErrors.motivoBaja"
                @update:model-value="clearServerError('motivoBaja')"
              />
            </div>
          </div>
        </section>

        <!-- Bloque específico del tipo -->
        <section class="form-section" v-if="form.vehiculo">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.vehiculo') }}
          </div>
          <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.matricula"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.matricula')"
                :rules="maxLengthRules(10)"
                lazy-rules
                :error="!!serverErrors.matricula"
                :error-message="serverErrors.matricula"
                @update:model-value="clearServerError('matricula')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.marca"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.marca')"
                :rules="maxLengthRules(45)"
                lazy-rules
                :error="!!serverErrors.marca"
                :error-message="serverErrors.marca"
                @update:model-value="clearServerError('marca')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.modelo"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.modelo')"
                :rules="maxLengthRules(45)"
                lazy-rules
                :error="!!serverErrors.modelo"
                :error-message="serverErrors.modelo"
                @update:model-value="clearServerError('modelo')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.fechaCompra"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.fechaCompra')"
                type="date"
                stack-label
                :error="!!serverErrors.fechaCompra"
                :error-message="serverErrors.fechaCompra"
                @update:model-value="clearServerError('fechaCompra')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.fechaPrimeraMatriculacion"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.fechaPrimeraMatriculacion')"
                type="date"
                stack-label
                :error="!!serverErrors.fechaPrimeraMatriculacion"
                :error-message="serverErrors.fechaPrimeraMatriculacion"
                @update:model-value="clearServerError('fechaPrimeraMatriculacion')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.fechaUltimaItvInicial"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.fechaUltimaItvInicial')"
                type="date"
                stack-label
                :error="!!serverErrors.fechaUltimaItvInicial"
                :error-message="serverErrors.fechaUltimaItvInicial"
                @update:model-value="clearServerError('fechaUltimaItvInicial')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.vehiculo.fechaVencimientoItvInicial"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.fechaVencimientoItvInicial')"
                type="date"
                stack-label
                :error="!!serverErrors.fechaVencimientoItvInicial"
                :error-message="serverErrors.fechaVencimientoItvInicial"
                @update:model-value="clearServerError('fechaVencimientoItvInicial')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.vehiculo.tipoFuncionamientoId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="tipoFuncionamientoSelect.shown.value"
                :loading="optionsLoading.tipoFuncionamiento"
                :label="t('inventario.form.labels.tipoFuncionamiento')"
                :error="!!serverErrors.tipoFuncionamientoId"
                :error-message="serverErrors.tipoFuncionamientoId"
                @filter="tipoFuncionamientoSelect.onFilter"
                @update:model-value="clearServerError('tipoFuncionamientoId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.vehiculo.responsableId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="responsableSelect.shown.value"
                :loading="optionsLoading.responsable"
                :label="t('inventario.form.labels.responsable')"
                :error="!!serverErrors.responsableId"
                :error-message="serverErrors.responsableId"
                @filter="responsableSelect.onFilter"
                @update:model-value="clearServerError('responsableId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.vehiculo.precio"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventario.form.labels.precio')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.precio"
                :error-message="serverErrors.precio"
                @update:model-value="
                  (val) => {
                    setBlockNumber('vehiculo', 'precio', val);
                    clearServerError('precio');
                  }
                "
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.vehiculo.kmsIniciales"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="1"
                class="elegant-input"
                :label="t('inventario.form.labels.kmsIniciales')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.kmsIniciales"
                :error-message="serverErrors.kmsIniciales"
                @update:model-value="
                  (val) => {
                    setBlockNumber('vehiculo', 'kmsIniciales', val);
                    clearServerError('kmsIniciales');
                  }
                "
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.vehiculo.horasIniciales"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="1"
                class="elegant-input"
                :label="t('inventario.form.labels.horasIniciales')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.horasIniciales"
                :error-message="serverErrors.horasIniciales"
                @update:model-value="
                  (val) => {
                    setBlockNumber('vehiculo', 'horasIniciales', val);
                    clearServerError('horasIniciales');
                  }
                "
              />
            </div>
            <div v-if="isEditMode && !vehiculoEsHoras" class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.vehiculo.kmsActuales"
                outlined
                dense
                hide-bottom-space
                disable
                type="number"
                class="elegant-input"
                :label="t('inventario.form.labels.kmsActuales')"
              />
            </div>
            <div v-if="isEditMode && vehiculoEsHoras" class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.vehiculo.horasActuales"
                outlined
                dense
                hide-bottom-space
                disable
                type="number"
                class="elegant-input"
                :label="t('inventario.form.labels.horasActuales')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-toggle
                v-model="form.vehiculo.renting"
                color="teal-9"
                :label="t('inventario.form.labels.renting')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-toggle
                v-model="form.vehiculo.vehiculoEspecial"
                color="teal-9"
                :label="t('inventario.form.labels.vehiculoEspecial')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-toggle
                v-model="form.vehiculo.critico"
                color="teal-9"
                :label="t('inventario.form.labels.critico')"
              />
            </div>
          </div>
        </section>

        <!-- Bloque específico del tipo -->
        <section class="form-section" v-if="form.maquinaria">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.maquinaria') }}
          </div>
          <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.maquinaria.marca"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.marca')"
                :rules="maxLengthRules(45)"
                lazy-rules
                :error="!!serverErrors.marca"
                :error-message="serverErrors.marca"
                @update:model-value="clearServerError('marca')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.maquinaria.modelo"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.modelo')"
                :rules="maxLengthRules(45)"
                lazy-rules
                :error="!!serverErrors.modelo"
                :error-message="serverErrors.modelo"
                @update:model-value="clearServerError('modelo')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.maquinaria.codInversion"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.codInversion')"
                :rules="maxLengthRules(100)"
                lazy-rules
                :error="!!serverErrors.codInversion"
                :error-message="serverErrors.codInversion"
                @update:model-value="clearServerError('codInversion')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                v-model="form.maquinaria.fechaCompra"
                outlined
                dense
                hide-bottom-space
                class="elegant-input"
                :label="t('inventario.form.labels.fechaCompra')"
                type="date"
                stack-label
                :error="!!serverErrors.fechaCompra"
                :error-message="serverErrors.fechaCompra"
                @update:model-value="clearServerError('fechaCompra')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.maquinaria.tipoFuncionamientoId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="tipoFuncionamientoSelect.shown.value"
                :loading="optionsLoading.tipoFuncionamiento"
                :label="t('inventario.form.labels.tipoFuncionamiento')"
                :error="!!serverErrors.tipoFuncionamientoId"
                :error-message="serverErrors.tipoFuncionamientoId"
                @filter="tipoFuncionamientoSelect.onFilter"
                @update:model-value="clearServerError('tipoFuncionamientoId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.maquinaria.kmsIniciales"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="1"
                class="elegant-input"
                :label="t('inventario.form.labels.kmsIniciales')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.kmsIniciales"
                :error-message="serverErrors.kmsIniciales"
                @update:model-value="
                  (val) => {
                    setBlockNumber('maquinaria', 'kmsIniciales', val);
                    clearServerError('kmsIniciales');
                  }
                "
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.maquinaria.horasIniciales"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="1"
                class="elegant-input"
                :label="t('inventario.form.labels.horasIniciales')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.horasIniciales"
                :error-message="serverErrors.horasIniciales"
                @update:model-value="
                  (val) => {
                    setBlockNumber('maquinaria', 'horasIniciales', val);
                    clearServerError('horasIniciales');
                  }
                "
              />
            </div>
            <div v-if="isEditMode" class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.maquinaria.kmsActuales"
                outlined
                dense
                hide-bottom-space
                disable
                type="number"
                class="elegant-input"
                :label="t('inventario.form.labels.kmsActuales')"
              />
            </div>
            <div v-if="isEditMode" class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.maquinaria.horasActuales"
                outlined
                dense
                hide-bottom-space
                disable
                type="number"
                class="elegant-input"
                :label="t('inventario.form.labels.horasActuales')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.maquinaria.responsableId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="responsableSelect.shown.value"
                :loading="optionsLoading.responsable"
                :label="t('inventario.form.labels.responsable')"
                :error="!!serverErrors.responsableId"
                :error-message="serverErrors.responsableId"
                @filter="responsableSelect.onFilter"
                @update:model-value="clearServerError('responsableId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-select
                v-model="form.maquinaria.vehiculoId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="0"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="vehiculoSelect.shown.value"
                :loading="optionsLoading.vehiculo"
                :label="t('inventario.form.labels.vehiculo')"
                :error="!!serverErrors.vehiculoId"
                :error-message="serverErrors.vehiculoId"
                @filter="vehiculoSelect.onFilter"
                @update:model-value="clearServerError('vehiculoId')"
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-input
                :model-value="form.maquinaria.precio"
                outlined
                dense
                hide-bottom-space
                type="number"
                min="0"
                step="any"
                class="elegant-input"
                :label="t('inventario.form.labels.precio')"
                :rules="[nonNegativeRule]"
                lazy-rules
                :error="!!serverErrors.precio"
                :error-message="serverErrors.precio"
                @update:model-value="
                  (val) => {
                    setBlockNumber('maquinaria', 'precio', val);
                    clearServerError('precio');
                  }
                "
              />
            </div>
            <div class="col-12 col-sm-6 col-md-3">
              <q-toggle
                v-model="form.maquinaria.critico"
                color="teal-9"
                :label="t('inventario.form.labels.critico')"
              />
            </div>
          </div>
        </section>

        <!-- Planes (vehículos y maquinaria) -->
        <section class="form-section" v-if="tipoId === 1 || tipoId === 2">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.planes') }}
          </div>
          <div class="row q-col-gutter-x-md q-col-gutter-y-xs">
            <div class="col-12 col-sm-6">
              <q-select
                v-if="canEditPlanes"
                v-model="form.planMantenimientoId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="300"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="mantenimientoShown"
                :loading="mantenimientoLoading"
                :label="t('inventario.form.planes.mantenimiento')"
                :placeholder="t('inventario.form.planes.heredar')"
                :hint="planEfectivoHint"
                :error="!!serverErrors.planMantenimientoId"
                :error-message="serverErrors.planMantenimientoId"
                @filter="onFilterMantenimiento"
                @update:model-value="clearServerError('planMantenimientoId')"
              >
                <template #no-option>
                  <q-item>
                    <q-item-section class="text-grey">
                      {{ t('inventario.form.planes.noResults') }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
              <q-input
                v-else
                :model-value="
                  planMantenimientoActual?.nombre ?? t('inventario.form.planes.heredar')
                "
                outlined
                dense
                readonly
                class="elegant-input"
                :label="t('inventario.form.planes.mantenimiento')"
                :hint="planEfectivoHint"
              />
            </div>
            <div class="col-12 col-sm-6" v-if="tipoId === 1">
              <q-select
                v-if="canEditPlanes"
                v-model="form.itvPlanId"
                outlined
                dense
                hide-bottom-space
                clearable
                use-input
                hide-selected
                fill-input
                input-debounce="300"
                emit-value
                map-options
                option-value="id"
                option-label="label"
                class="elegant-input"
                :options="itvShown"
                :loading="itvLoading"
                :label="t('inventario.form.planes.itv')"
                :error="!!serverErrors.itvPlanId"
                :error-message="serverErrors.itvPlanId"
                @filter="onFilterItv"
                @update:model-value="clearServerError('itvPlanId')"
              >
                <template #no-option>
                  <q-item>
                    <q-item-section class="text-grey">
                      {{ t('inventario.form.planes.noResults') }}
                    </q-item-section>
                  </q-item>
                </template>
              </q-select>
              <q-input
                v-else
                :model-value="itvPlanActual?.nombre ?? t('inventario.form.planes.sinPlanItv')"
                outlined
                dense
                readonly
                class="elegant-input"
                :label="t('inventario.form.planes.itv')"
              />
            </div>
          </div>
        </section>

        <!-- Bloque específico del tipo -->
        <section class="form-section" v-if="form.epi">
          <div class="form-section__title text-subtitle1 text-weight-bold font-outfit q-mb-sm">
            {{ t('inventario.form.sections.epi') }}
          </div>
          <div class="text-subtitle2 q-mb-xs">{{ t('inventario.form.labels.stockMinimo') }}</div>

          <div v-if="almacenesLoading" class="row items-center q-gutter-sm text-blue-grey-7">
            <q-spinner color="teal-9" size="20px" />
            <span>{{ t('inventario.form.stockMinimo.loading') }}</span>
          </div>
          <q-banner v-else-if="almacenes === null" dense rounded class="bg-red-1 text-red-10">
            {{ t('inventario.form.stockMinimo.loadError') }}
            <template #action>
              <q-btn
                flat
                no-caps
                color="red-10"
                :label="t('inventario.form.stockMinimo.retry')"
                @click="loadAlmacenes"
              />
            </template>
          </q-banner>
          <div v-else-if="!form.epi.stocksMinimos.length" class="text-blue-grey-7">
            {{ t('inventario.form.stockMinimo.empty') }}
          </div>
          <q-markup-table v-else dense flat bordered separator="horizontal" class="stock-table">
            <thead>
              <tr>
                <th class="text-left">{{ t('inventario.form.stockMinimo.almacen') }}</th>
                <th class="text-left stock-table__value">
                  {{ t('inventario.form.labels.stockMinimo') }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in form.epi.stocksMinimos" :key="fila.almacenId">
                <td class="stock-table__name">{{ fila.almacenNombre }}</td>
                <td class="stock-table__value">
                  <!-- La máscara solo admite dígitos: hasta 5, sin signo ni decimales. -->
                  <q-input
                    :model-value="fila.stockMinimo === null ? '' : String(fila.stockMinimo)"
                    outlined
                    dense
                    hide-bottom-space
                    type="text"
                    inputmode="numeric"
                    mask="#####"
                    class="elegant-input stock-table__input"
                    input-class="text-right"
                    :aria-label="`${t('inventario.form.labels.stockMinimo')} ${fila.almacenNombre}`"
                    :error="!!serverErrors[stockErrorKey(fila.almacenId)]"
                    :error-message="serverErrors[stockErrorKey(fila.almacenId)]"
                    @update:model-value="
                      (val) => {
                        fila.stockMinimo = toNumberOrNull(val);
                        clearServerError(stockErrorKey(fila.almacenId));
                      }
                    "
                  />
                </td>
              </tr>
            </tbody>
          </q-markup-table>
        </section>
      </q-form>
      <InventarioDuplicarDialog
        v-if="canDuplicate && elemId !== null"
        v-model="duplicarVisible"
        :tipo-id="tipoId"
        :elem-id="elemId"
      />
    </component>
  </component>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuasar, type QForm } from 'quasar';
import { AxiosError } from 'axios';
import { useI18n } from 'vue-i18n';
import {
  useElemsInventarioStore,
  type ElemInventarioForm,
  type PlanMantenimientoEfectivo,
  type TipoElemInventarioId,
} from '@/stores/elemsInventario';
import { useCategoriasStore } from '@/stores/categorias';
import { useSubcategoriasStore, type Subcategoria } from '@/stores/subcategorias';
import { useDelegacionesStore } from '@/stores/delegaciones';
import { useUbicacionesStore, type Ubicacion } from '@/stores/ubicaciones';
import { useDepartamentosStore } from '@/stores/departamentos';
import { useProveedoresStore } from '@/stores/proveedores';
import { useAuxiliaresInventarioStore } from '@/stores/auxiliaresInventario';
import { useUsersStore } from '@/stores/users';
import { getApiErrorMessage } from '@/utils/api-error';
import { useInventarioPdf } from '@/composables/useInventarioPdf';
import { useUnidadRuta } from '@/composables/useUnidadRuta';
import { useAuthStore } from '@/stores/auth';
import { useAlmacenesStore, type Almacen } from '@/stores/almacenes';
import { filasStocksMinimos, stocksMinimosRellenos } from '@/utils/stock-minimo';
import { useMantenimientoPlanesStore } from '@/stores/mantenimientoPlanes';
import { useItvPlanesStore } from '@/stores/itvPlanes';
import InventarioDuplicarDialog from '@/components/inventario/InventarioDuplicarDialog.vue';
import AdminPageWrapper from '@/components/common/AdminPageWrapper.vue';
import GlassCard from '@/components/common/GlassCard.vue';

const props = defineProps<{
  tipoId: TipoElemInventarioId;
  /** Se renderiza dentro de la carpeta «Información»: sin título, wrapper ni card propios. */
  embedded?: boolean;
  /** Al cambiar, el detalle se vuelve a cargar (campos de solo lectura calculados por el backend). */
  refreshKey?: number;
}>();

const $q = useQuasar();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const elemsStore = useElemsInventarioStore();
const categoriasStore = useCategoriasStore();
const subcategoriasStore = useSubcategoriasStore();
const delegacionesStore = useDelegacionesStore();
const ubicacionesStore = useUbicacionesStore();
const departamentosStore = useDepartamentosStore();
const proveedoresStore = useProveedoresStore();
const auxiliaresStore = useAuxiliaresInventarioStore();
const usersStore = useUsersStore();
const almacenesStore = useAlmacenesStore();
const mantenimientoPlanesStore = useMantenimientoPlanesStore();
const itvPlanesStore = useItvPlanesStore();
const { loading: generatingPdf, generate: generatePdf } = useInventarioPdf();
const auth = useAuthStore();
const canDuplicate = computed(() => auth.hasPermission('elementos_inventario.crear'));
const duplicarVisible = ref(false);

const wrapperAttrs = computed(() => (props.embedded ? {} : { wide: true, alignTop: true }));
const cardAttrs = computed(() =>
  props.embedded ? {} : { class: 'q-pa-md animate__fadeIn', style: 'min-height: 50vh' },
);

const TIPO_KEYS = { 1: 'vehiculos', 2: 'maquinaria', 3: 'epis' } as const;
const tipoKey = computed(() => TIPO_KEYS[props.tipoId]);
const listPath = computed(() => `/inventario/${tipoKey.value}`);

// Una misma pantalla sirve para alta (sin :id) y edición (con :id).
const elemId = computed(() => {
  const raw = route.params.id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(id) && id > 0 ? id : null;
});
const isEditMode = computed(() => elemId.value !== null);

const pageTitle = computed(() =>
  isEditMode.value
    ? t(`inventario.form.editTitle.${tipoKey.value}`)
    : t(`inventario.form.createTitle.${tipoKey.value}`),
);

const formRef = ref<QForm | null>(null);
const loading = ref(false);
const saving = ref(false);

// Bloque específico del tipo con valores por defecto (booleanos a false, resto null).
function withBlock(base: ElemInventarioForm, tipoId: TipoElemInventarioId): ElemInventarioForm {
  if (tipoId === 1) {
    base.vehiculo ??= {
      matricula: null,
      marca: null,
      modelo: null,
      fechaCompra: null,
      fechaPrimeraMatriculacion: null,
      fechaUltimaItvInicial: null,
      fechaVencimientoItvInicial: null,
      renting: false,
      precio: null,
      kmsIniciales: null,
      horasIniciales: null,
      kmsActuales: null,
      horasActuales: null,
      responsableId: null,
      vehiculoEspecial: false,
      tipoFuncionamientoId: null,
      critico: false,
    };
  } else if (tipoId === 2) {
    base.maquinaria ??= {
      marca: null,
      modelo: null,
      fechaCompra: null,
      tipoFuncionamientoId: null,
      kmsIniciales: null,
      horasIniciales: null,
      kmsActuales: null,
      horasActuales: null,
      codInversion: null,
      precio: null,
      responsableId: null,
      vehiculoId: null,
      critico: false,
    };
  } else {
    base.epi ??= { stocksMinimos: [] };
  }
  return base;
}

function emptyForm(): ElemInventarioForm {
  return withBlock(
    {
      nombre: '',
      descripcion: null,
      referencia: null,
      categoriaId: null,
      subcategoriaId: null,
      estadoId: 1,
      fechaAlta: null,
      fechaBaja: null,
      motivoBaja: null,
      delegacionId: null,
      ubicacionId: null,
      departamentoId: null,
      localizacion: null,
      comentario: null,
      proveedorId: null,
      nSerie: null,
      planMantenimientoId: null,
      itvPlanId: null,
    },
    props.tipoId,
  );
}

const form = ref<ElemInventarioForm>(emptyForm());

// Lectura actual de solo lectura de vehículos: kms u horas según el tipo de funcionamiento (null → km).
const { esHoras: vehiculoEsHoras } = useUnidadRuta(() => form.value.vehiculo?.tipoFuncionamientoId);

// --- Validaciones ------------------------------------------------------------

const requiredRule = (val: unknown) =>
  (val !== null && val !== undefined && val !== '') || t('inventario.form.validation.required');

function maxLengthRules(max: number) {
  return [
    (val: string | null) =>
      (val ?? '').length <= max || t('inventario.form.validation.maxLength', { max }),
  ];
}

const nonNegativeRule = (val: number | null) =>
  val === null || val >= 0 || t('inventario.form.validation.nonNegative');

// q-input type=number emite string (vacío = ''): el modelo guarda number | null.
function toNumberOrNull(val: string | number | null): number | null {
  if (val === null || val === '') return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

// Los handlers inline pierden el narrowing del v-if, así que el bloque se resuelve aquí.
function setBlockNumber(block: 'vehiculo' | 'maquinaria', field: string, val: unknown) {
  const target = form.value[block] as Record<string, unknown> | undefined;
  if (target) target[field] = toNumberOrNull(val as string | number | null);
}

const nombreRules = [
  (val: string) => !!val?.trim() || t('inventario.form.validation.required'),
  ...maxLengthRules(250),
];

// --- Errores 422 por campo ---------------------------------------------------

const serverErrors = ref<Record<string, string>>({});

function clearServerError(field: string) {
  if (serverErrors.value[field]) {
    const rest = { ...serverErrors.value };
    delete rest[field];
    serverErrors.value = rest;
  }
}

function snakeToCamel(text: string) {
  return text.replace(/_([a-z])/g, (_m, c: string) => c.toUpperCase());
}

const stockErrorKey = (almacenId: number) => `stockMinimo:${almacenId}`;

// Convierte `errors` de un 422 (claves como `referencia` o `vehiculo.matricula`) en errores
// por campo. `almacenIds` son los almacenes enviados, en orden, para asignar cada
// `epi.stocks_minimos.N.*` a su fila. Devuelve true si se mapeó al menos uno.
function applyServerErrors(error: unknown, almacenIds: number[]): boolean {
  if (!(error instanceof AxiosError) || error.response?.status !== 422) return false;
  const errors = (error.response.data as { errors?: Record<string, string[]> } | undefined)?.errors;
  if (!errors) return false;
  const mapped: Record<string, string> = {};
  for (const [key, messages] of Object.entries(errors)) {
    const message = messages?.[0];
    if (!message) continue;
    if (key.startsWith('epi.stocks_minimos')) {
      // Sin fila a la que asignarlo no se mapea, para que salga el aviso general.
      const almacenId = almacenIds[Number(key.split('.')[2] ?? NaN)];
      if (almacenId !== undefined) mapped[stockErrorKey(almacenId)] = message;
      continue;
    }
    const last = key.split('.').pop() ?? key;
    mapped[snakeToCamel(last)] = message;
  }
  serverErrors.value = mapped;
  return Object.keys(mapped).length > 0;
}

// --- Stock mínimo por almacén (solo EPIs) ------------------------------------

// null = sin cargar (o carga fallida): en ese caso no se envía el bloque `epi`.
const almacenes = ref<Almacen[] | null>(null);
const almacenesLoading = ref(false);

// Se llama tanto al llegar los almacenes como al cargar el detalle, en cualquier orden.
function syncStocksMinimos() {
  const epi = form.value.epi;
  if (!epi || almacenes.value === null) return;
  epi.stocksMinimos = filasStocksMinimos(almacenes.value, epi.stocksMinimos);
}

async function loadAlmacenes() {
  almacenesLoading.value = true;
  try {
    almacenes.value = await almacenesStore.fetchAllAlmacenes();
    syncStocksMinimos();
  } catch {
    almacenes.value = null; // el aviso con «Reintentar» se muestra en la sección
  } finally {
    almacenesLoading.value = false;
  }
}

// --- Selects -----------------------------------------------------------------

interface SelectOption {
  id: number;
  label: string;
}

// Select con filtro por texto sobre una lista (que puede depender de otros campos).
function createSelect(source: () => SelectOption[]) {
  const needle = ref('');
  const shown = computed(() => {
    const text = needle.value.trim().toLowerCase();
    const options = source();
    return text ? options.filter((o) => o.label.toLowerCase().includes(text)) : options;
  });
  function onFilter(val: string, update: (callback: () => void) => void) {
    update(() => {
      needle.value = val;
    });
  }
  return { shown, onFilter };
}

const categorias = ref<SelectOption[]>([]);
const allSubcategorias = ref<Subcategoria[]>([]);
const delegaciones = ref<SelectOption[]>([]);
const allUbicaciones = ref<Ubicacion[]>([]);
const departamentos = ref<SelectOption[]>([]);
const proveedores = ref<SelectOption[]>([]);
const estados = ref<SelectOption[]>([]);
const tiposFuncionamiento = ref<SelectOption[]>([]);
const responsables = ref<SelectOption[]>([]);
const vehiculos = ref<SelectOption[]>([]);

const categoriaSelect = createSelect(() => categorias.value);
const subcategoriaSelect = createSelect(() =>
  allSubcategorias.value
    .filter((s) => s.categoriaId === form.value.categoriaId)
    .map((s) => ({ id: s.id, label: s.nombre })),
);
const delegacionSelect = createSelect(() => delegaciones.value);
const ubicacionSelect = createSelect(() =>
  allUbicaciones.value
    .filter((u) => u.delegacionId === form.value.delegacionId)
    .map((u) => ({ id: u.id, label: u.nombre })),
);
const departamentoSelect = createSelect(() => departamentos.value);
const proveedorSelect = createSelect(() => proveedores.value);
const tipoFuncionamientoSelect = createSelect(() => tiposFuncionamiento.value);
const responsableSelect = createSelect(() => responsables.value);
const vehiculoSelect = createSelect(() => vehiculos.value);

// Si GET /estados falla (403), se usan los dos estados conocidos para no bloquear el formulario.
const estadoOptions = computed<SelectOption[]>(() =>
  estados.value.length
    ? estados.value
    : [
        { id: 1, label: t('inventario.estados.active') },
        { id: 0, label: t('inventario.estados.inactive') },
      ],
);

function onCategoriaChange() {
  form.value.subcategoriaId = null;
  clearServerError('categoriaId');
}

function onDelegacionChange() {
  form.value.ubicacionId = null;
  clearServerError('delegacionId');
}

function toOptions<T extends { id: number; nombre: string }>(items: T[]): SelectOption[] {
  return items.map((i) => ({ id: i.id, label: i.nombre }));
}

// Estado de carga por select (SPEC 74): el formulario se muestra sin esperar a las opciones.
type OptionsKey =
  | 'categoria'
  | 'subcategoria'
  | 'estado'
  | 'delegacion'
  | 'ubicacion'
  | 'departamento'
  | 'proveedor'
  | 'tipoFuncionamiento'
  | 'responsable'
  | 'vehiculo';

const optionsLoading = reactive<Record<OptionsKey, boolean>>({
  categoria: false,
  subcategoria: false,
  estado: false,
  delegacion: false,
  ubicacion: false,
  departamento: false,
  proveedor: false,
  tipoFuncionamiento: false,
  responsable: false,
  vehiculo: false,
});

// Solo la categoría es obligatoria: «Guardar» espera a que tenga opciones.
const requiredOptionsLoading = computed(() => optionsLoading.categoria);

function track<T>(key: OptionsKey, promise: Promise<T>): Promise<T> {
  optionsLoading[key] = true;
  return promise.finally(() => {
    optionsLoading[key] = false;
  });
}

// Un fallo de carga de un select (p. ej. 403 por permisos) deja su lista vacía con un aviso.
async function loadSelectOptions() {
  const loaders: Promise<unknown>[] = [
    track(
      'categoria',
      categoriasStore
        .fetchAllCategorias(props.tipoId)
        .then((r) => (categorias.value = toOptions(r))),
    ),
    track(
      'subcategoria',
      subcategoriasStore
        .fetchAllSubcategorias({ tipoElementoInventarioId: props.tipoId })
        .then((r) => (allSubcategorias.value = r)),
    ),
    track(
      'delegacion',
      delegacionesStore.fetchAllDelegaciones().then((r) => (delegaciones.value = toOptions(r))),
    ),
    track(
      'ubicacion',
      ubicacionesStore.fetchAllUbicaciones().then((r) => (allUbicaciones.value = r)),
    ),
    track(
      'departamento',
      departamentosStore.fetchAllDepartamentos().then((r) => (departamentos.value = toOptions(r))),
    ),
    track(
      'proveedor',
      proveedoresStore.fetchAllProveedores().then((r) => (proveedores.value = toOptions(r))),
    ),
    track(
      'estado',
      auxiliaresStore
        .fetchEstados()
        .then((r) => (estados.value = r.map((e) => ({ id: e.id, label: e.descripcion })))),
    ),
  ];
  // Vehículos y maquinaria comparten responsable.
  if (props.tipoId !== 3) {
    loaders.push(
      track(
        'responsable',
        usersStore
          .fetchUsersSelector()
          .then((r) => (responsables.value = r.map((u) => ({ id: u.id, label: u.name })))),
      ),
    );
  }
  // Vehículos y maquinaria comparten tipo de funcionamiento.
  if (props.tipoId === 1 || props.tipoId === 2) {
    loaders.push(
      track(
        'tipoFuncionamiento',
        auxiliaresStore
          .fetchTiposFuncionamiento()
          .then(
            (r) => (tiposFuncionamiento.value = r.map((e) => ({ id: e.id, label: e.descripcion }))),
          ),
      ),
    );
  }
  if (props.tipoId === 2) {
    loaders.push(
      track(
        'vehiculo',
        elemsStore.fetchAllVehiculos().then(
          (r) =>
            (vehiculos.value = r.map((v) => ({
              id: v.id,
              label:
                `${[v.referencia, v.matricula].filter(Boolean).join(' / ')} ${v.nombre}`.trim(),
            }))),
        ),
      ),
    );
  }
  const results = await Promise.allSettled(loaders);
  if (results.some((r) => r.status === 'rejected')) {
    $q.notify({ type: 'warning', message: t('inventario.form.optionsError') });
  }
}

// --- Planes (vehículos y maquinaria) ------------------------------------------

const canEditPlanes = computed(() =>
  auth.hasPermission(
    isEditMode.value ? 'elementos_inventario.editar' : 'elementos_inventario.crear',
  ),
);

// Datos de solo lectura del detalle: plan propio, plan efectivo e ITV (pueden estar inactivos).
const planMantenimientoActual = ref<{ id: number; nombre: string } | null>(null);
const planEfectivo = ref<PlanMantenimientoEfectivo | null>(null);
const itvPlanActual = ref<{ id: number; nombre: string } | null>(null);

const mantenimientoOptions = ref<SelectOption[]>([]);
const itvOptions = ref<SelectOption[]>([]);
const mantenimientoLoading = ref(false);
const itvLoading = ref(false);

// Las opciones remotas solo incluyen planes activos: se añade el plan actual aunque esté inactivo.
function withCurrent(
  options: SelectOption[],
  current: { id: number; nombre: string } | null,
  selectedId: number | null,
) {
  if (!current || selectedId !== current.id || options.some((o) => o.id === current.id)) {
    return options;
  }
  return [{ id: current.id, label: current.nombre }, ...options];
}

const mantenimientoShown = computed(() =>
  withCurrent(
    mantenimientoOptions.value,
    planMantenimientoActual.value,
    form.value.planMantenimientoId,
  ),
);
const itvShown = computed(() =>
  withCurrent(itvOptions.value, itvPlanActual.value, form.value.itvPlanId),
);

const planEfectivoHint = computed(() => {
  const efectivo = planEfectivo.value;
  if (!efectivo) return t('inventario.form.planes.sinPlan');
  return t('inventario.form.planes.efectivo', {
    nombre: efectivo.nombre,
    origen: t(`inventario.form.planes.origen.${efectivo.origen}`),
  });
});

// Búsqueda remota; ante un error (p. ej. 403) se avisa y el valor actual sigue visible.
async function searchPlanes(
  search: (text: string) => Promise<{ id: number; nombre: string }[]>,
  target: typeof mantenimientoOptions,
  loadingFlag: typeof mantenimientoLoading,
  text: string,
  update: (callback: () => void) => void,
  abort: () => void,
) {
  loadingFlag.value = true;
  try {
    const result = await search(text);
    update(() => {
      target.value = result.map((p) => ({ id: p.id, label: p.nombre }));
    });
  } catch (error) {
    abort();
    notifyError(error, t('inventario.form.planes.optionsError'));
  } finally {
    loadingFlag.value = false;
  }
}

function onFilterMantenimiento(
  text: string,
  update: (callback: () => void) => void,
  abort: () => void,
) {
  void searchPlanes(
    (v) => mantenimientoPlanesStore.searchPlanesActivos(v),
    mantenimientoOptions,
    mantenimientoLoading,
    text,
    update,
    abort,
  );
}

function onFilterItv(text: string, update: (callback: () => void) => void, abort: () => void) {
  void searchPlanes(
    (v) => itvPlanesStore.searchPlanesActivos(v),
    itvOptions,
    itvLoading,
    text,
    update,
    abort,
  );
}

// --- Imagen ------------------------------------------------------------------

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

const fileInputRef = ref<HTMLInputElement | null>(null);
const currentImageUrl = ref<string | null>(null); // imagenUrl del elemento (edición)
const pendingImage = ref<File | null>(null); // alta: se sube tras crear el elemento
const pendingPreviewUrl = ref<string | null>(null);
const uploadingImage = ref(false);

const imagePreviewUrl = computed(() => pendingPreviewUrl.value ?? currentImageUrl.value);

function clearPendingImage() {
  if (pendingPreviewUrl.value) URL.revokeObjectURL(pendingPreviewUrl.value);
  pendingImage.value = null;
  pendingPreviewUrl.value = null;
}

async function onFileSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = ''; // permite volver a elegir el mismo fichero
  if (!file) return;

  if (!IMAGE_TYPES.includes(file.type)) {
    $q.notify({
      type: 'negative',
      color: 'red-9',
      message: t('inventario.form.image.invalidType'),
    });
    return;
  }
  if (file.size > IMAGE_MAX_BYTES) {
    $q.notify({ type: 'negative', color: 'red-9', message: t('inventario.form.image.tooLarge') });
    return;
  }

  if (elemId.value === null) {
    clearPendingImage();
    pendingImage.value = file;
    pendingPreviewUrl.value = URL.createObjectURL(file);
    return;
  }

  uploadingImage.value = true;
  try {
    currentImageUrl.value = await elemsStore.uploadImagen(elemId.value, props.tipoId, file);
    $q.notify({ type: 'positive', color: 'teal-9', message: t('inventario.form.image.uploaded') });
  } catch (error) {
    notifyError(error, t('inventario.form.image.uploadFailed'));
  } finally {
    uploadingImage.value = false;
  }
}

onBeforeUnmount(clearPendingImage);

// --- Carga, guardado y navegación -------------------------------------------

function notifyError(error: unknown, fallback: string) {
  $q.notify({ type: 'negative', color: 'red-9', message: getApiErrorMessage(error, fallback) });
}

function goToList() {
  void router.push(listPath.value);
}

async function loadElem(id: number) {
  try {
    const detail = await elemsStore.fetchElem(id);
    if (detail.tipoElementoInventarioId !== props.tipoId) {
      $q.notify({ type: 'negative', color: 'red-9', message: t('inventario.form.wrongType') });
      void router.replace(listPath.value);
      return;
    }
    form.value = withBlock(detail.form, props.tipoId);
    syncStocksMinimos();
    currentImageUrl.value = detail.imagenUrl;
    planMantenimientoActual.value = detail.planMantenimiento;
    planEfectivo.value = detail.planMantenimientoEfectivo;
    itvPlanActual.value = detail.itvPlan;
  } catch (error) {
    notifyError(error, t('inventario.form.loadError'));
    void router.replace(listPath.value);
  }
}

async function onGeneratePdf() {
  if (elemId.value !== null) await generatePdf(props.tipoId, elemId.value);
}

async function onSubmit() {
  const isValid = await formRef.value?.validate();
  if (!isValid) return;

  serverErrors.value = {};
  saving.value = true;
  // Se fija antes de enviar: el usuario puede seguir editando mientras se guarda.
  const almacenIds = stocksMinimosRellenos(form.value.epi?.stocksMinimos ?? []).map(
    (s) => s.almacenId,
  );
  try {
    // Sin los almacenes cargados no se envía `epi`, para no borrar mínimos.
    const payload = { ...form.value };
    if (almacenes.value === null) delete payload.epi;
    if (elemId.value !== null) {
      await elemsStore.updateElem(elemId.value, props.tipoId, payload);
    } else {
      const newId = await elemsStore.createElem(props.tipoId, payload);
      if (pendingImage.value) {
        // El elemento ya existe: si la imagen falla, se avisa y se sigue al listado.
        try {
          await elemsStore.uploadImagen(newId, props.tipoId, pendingImage.value);
        } catch (imageError) {
          $q.notify({
            type: 'negative',
            color: 'red-9',
            message: getApiErrorMessage(imageError, t('inventario.form.image.uploadError')),
          });
        }
      }
    }
    $q.notify({
      type: 'positive',
      color: 'teal-9',
      message: t(
        isEditMode.value
          ? 'inventario.form.saveSuccessUpdate'
          : 'inventario.form.saveSuccessCreate',
      ),
    });
    goToList();
  } catch (error) {
    // Con errores mapeados a campos basta el mensaje bajo cada uno; si no, aviso general.
    if (!applyServerErrors(error, almacenIds)) {
      notifyError(error, t('inventario.form.saveError'));
    }
  } finally {
    saving.value = false;
  }
}

watch(
  () => props.refreshKey,
  (value, previous) => {
    if (value !== undefined && value !== previous && elemId.value !== null) {
      void loadElem(elemId.value);
    }
  },
);

onMounted(async () => {
  // Las opciones se cargan en segundo plano (cada select muestra su estado de carga). El spinner
  // global solo cubre el detalle en edición; en alta el formulario se pinta de inmediato.
  void loadSelectOptions();
  if (props.tipoId === 3) void loadAlmacenes();
  if (elemId.value === null) return;
  loading.value = true;
  try {
    await loadElem(elemId.value);
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.form-actions {
  padding: 10px 16px;
  border-radius: 8px;
  background: #00695c;
  box-shadow: 0 2px 8px rgba(0, 77, 64, 0.35);
}
/* Fondo oscuro: las clases de color de Quasar usan !important, así que se sobrescriben igual. */
.form-actions :deep(.q-btn) {
  color: #fff !important;
}
.form-actions :deep(.q-btn[type='submit']) {
  background: #fff !important;
  color: #004d40 !important;
}
.form-section {
  padding: 12px 16px;
  border-radius: 8px;
  border-left: 4px solid #90a4ae;
  background: rgba(144, 164, 174, 0.1);
}
.form-section__title {
  color: #37474f;
}
.stock-table {
  max-width: 420px;
}
.stock-table td {
  padding-top: 2px;
  padding-bottom: 2px;
}
/* Control compacto, dimensionado para 5 cifras. */
.stock-table__input {
  width: 84px;
}
.stock-table__input :deep(.q-field__control),
.stock-table__input :deep(.q-field__native) {
  height: 28px;
  min-height: 28px;
}
.stock-table__input :deep(.q-field__control) {
  padding: 0 8px;
}
.stock-table thead th {
  background: #00695c;
  color: #fff;
}
.stock-table__name {
  white-space: normal;
}
.stock-table__value {
  width: 120px;
}
/* Datos generales: destaca sobre el resto con el teal de la marca. */
.form-section--general {
  border-left-color: #00695c;
  background: rgba(0, 150, 136, 0.14);
  box-shadow: 0 1px 6px rgba(0, 105, 92, 0.18);
}
.form-section--general .form-section__title {
  color: #004d40;
}
</style>
