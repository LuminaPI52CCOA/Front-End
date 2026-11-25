import { useState } from 'react';
import { useForm, FormProvider, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, ArrowLeft, Loader2 } from 'lucide-react';
import { patientSchema, STEP_FIELDS, isMinor } from './patientSchema';
import { Stepper } from './Stepper/Stepper';
import { PersonalDataForm } from './PersonalDataForm/PersonalDataForm';
import { AddressContactForm } from './AddressContactForm/AddressContactForm';
import { LegalGuardianForm } from './LegalGuardianForm/LegalGuardianForm';
import { createPatient } from '../../services/patientService';
import styles from './PatientRegistration.module.css';

export const PatientRegistration = ({ onSuccess }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [submittedData, setSubmittedData] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState(null);

  const methods = useForm({
    resolver: zodResolver(patientSchema),
    mode: 'onTouched',
    defaultValues: {
      nomeCompleto: '',
      estadoCivil: '',
      cpf: '',
      rg: '',
      dataNascimento: '',
      naturalidade: '',
      nacionalidade: 'Brasil',
      convenio: '',
      sexo: '',
      cep: '',
      rua: '',
      bairro: '',
      numero: '',
      complemento: '',
      email: '',
      telefone: '',
      indicadoPor: '',
      nomeResponsavel: '',
      cpfResponsavel: '',
      rgResponsavel: '',
      grauParentesco: '',
    },
  });

  const { control, trigger, handleSubmit, clearErrors } = methods;

  const dataNascimento = useWatch({ control, name: 'dataNascimento' });
  const minor = isMinor(dataNascimento);
  const lastStepIndex = minor ? 2 : 1;
  const activeStep = Math.min(currentStep, lastStepIndex);

  const handleNextStep = async () => {
    // Valida apenas os campos da etapa atual antes de avançar
    const isCurrentStepValid = await trigger(STEP_FIELDS[activeStep]);
    if (isCurrentStepValid) {
      const nextStep = Math.min(activeStep + 1, lastStepIndex);
      if (nextStep !== activeStep && STEP_FIELDS[nextStep]) {
        clearErrors(STEP_FIELDS[nextStep]);
      }
      setCurrentStep(nextStep);
    }
  };

  const handlePrevStep = () => {
    const prevStep = Math.max(activeStep - 1, 0);
    if (STEP_FIELDS[prevStep]) {
      clearErrors(STEP_FIELDS[prevStep]);
    }
    setCurrentStep(prevStep);
  };

  const handleStepClick = async (targetStep) => {
    if (targetStep > lastStepIndex) return;

    if (targetStep < activeStep) {
      // Sempre permite voltar para etapas anteriores já visualizadas
      if (STEP_FIELDS[targetStep]) {
        clearErrors(STEP_FIELDS[targetStep]);
      }
      setCurrentStep(targetStep);
    } else if (targetStep > activeStep) {
      // Para avançar clicando no stepper, valida sequencialmente as etapas intermediárias
      for (let s = activeStep; s < targetStep; s++) {
        const isStepValid = await trigger(STEP_FIELDS[s]);
        if (!isStepValid) {
          setCurrentStep(s);
          return;
        }
      }
      if (STEP_FIELDS[targetStep]) {
        clearErrors(STEP_FIELDS[targetStep]);
      }
      setCurrentStep(targetStep);
    }
  };

  const handleFormSubmit = (e) => {
    if (!isFinalStep) {
      e.preventDefault();
      handleNextStep();
    } else {
      handleSubmit(onSubmit)(e);
    }
  };

  const onSubmit = async (data) => {
    // Valida todos os campos da etapa final
    const finalData = { ...data };
    if (!minor) {
      delete finalData.nomeResponsavel;
      delete finalData.cpfResponsavel;
      delete finalData.rgResponsavel;
      delete finalData.grauParentesco;
    }

    setIsSubmitting(true);
    setApiError(null);

    const result = await createPatient(finalData);
    setIsSubmitting(false);

    if (result.success) {
      setSubmittedData(finalData);
      setApiError(null);
      if (onSuccess) {
        onSuccess({
          ...finalData,
          idCliente: result.data?.idCliente ?? result.data?.id ?? null,
        });
      }
    } else {
      setSubmittedData(finalData);
      setApiError(result.error);
    }
  };

  const isFinalStep = activeStep === lastStepIndex;

  return (
    <div className={styles.pageContainer}>
      <div className={styles.contentWrapper}>
        {/* Menu de etapas (Stepper) */}
        <Stepper
          currentStep={activeStep}
          onStepClick={handleStepClick}
          isMinor={minor}
        />

        {/* Container principal do formulário */}
        <div className={styles.formCard}>
          {submittedData && !apiError && (
            <div className={styles.successBanner} role="status">
              ✓ Paciente cadastrado com sucesso!
            </div>
          )}

          {submittedData && apiError && (
            <div
              className={styles.successBanner}
              role="alert"
              style={{ backgroundColor: '#FEF3C7', borderColor: '#FDE68A', color: '#92400E' }}
            >
              Não foi possível concluir o cadastro: {apiError}
            </div>
          )}

          <FormProvider {...methods}>
            <form onSubmit={handleFormSubmit} noValidate>
              {activeStep === 0 && <PersonalDataForm />}
              {activeStep === 1 && <AddressContactForm />}
              {activeStep === 2 && minor && <LegalGuardianForm />}

              <div className={styles.footerDivider}>
                {activeStep > 0 && (
                  <button
                    type="button"
                    className={styles.backButton}
                    onClick={handlePrevStep}
                    disabled={isSubmitting}
                  >
                    <ArrowLeft size={18} />
                    Voltar
                  </button>
                )}

                {!isFinalStep ? (
                  <button
                    type="button"
                    className={styles.submitButton}
                    onClick={handleNextStep}
                    disabled={isSubmitting}
                  >
                    Próximo
                    <ArrowRight size={18} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        Cadastrando...
                        <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} />
                      </>
                    ) : (
                      <>
                        Cadastrar
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </FormProvider>
        </div>
      </div>
    </div>
  );
};
