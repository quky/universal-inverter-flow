/**
 * Renderer-agnostic resolved entity map shared between Adapter Mapper and Manual Mapper.
 */

import type {
  AcVoltageReference,
  BatteryPowerMode,
  ConfigMode,
  CurrentUnitOverride,
  GridHysteresisConfig,
  GridPowerMode,
  PhaseTopology,
  PowerUnitOverride,
  PvVoltageStrategy,
  SupplyModeSourceType,
  VoltageUnitOverride,
} from '../config/schema';

export type GridConfirmationOwner =
  | 'backend'
  | 'frontend_hysteresis'
  | 'immediate';

export interface ResolvedEntityMap {
  readonly mode: ConfigMode;
  readonly adapterInstance?: string;
  readonly gridConfirmationOwner: GridConfirmationOwner;
  readonly topology: PhaseTopology;
  readonly acVoltageReference: AcVoltageReference;
  readonly exportSupported: boolean;
  readonly hystParams: GridHysteresisConfig;

  readonly solar: {
    readonly powerEntity?: string;
    readonly powerUnit: PowerUnitOverride;
    readonly voltageEntity?: string;
    readonly voltageUnit: VoltageUnitOverride;
    readonly voltageStrategy: PvVoltageStrategy;
    readonly mppt1PowerEntity?: string;
    readonly mppt1VoltageEntity?: string;
    readonly mppt1CurrentEntity?: string;
    readonly mppt2PowerEntity?: string;
    readonly mppt2VoltageEntity?: string;
    readonly mppt2CurrentEntity?: string;
  };

  readonly battery: {
    readonly socEntity?: string;
    readonly powerMode?: BatteryPowerMode;
    readonly powerEntity?: string;
    readonly powerUnit: PowerUnitOverride;
    readonly chargePowerEntity?: string;
    readonly dischargePowerEntity?: string;
    readonly voltageEntity?: string;
    readonly voltageUnit: VoltageUnitOverride;
    readonly currentEntity?: string;
    readonly currentUnit: CurrentUnitOverride;
    readonly operatingModeEntity?: string;
    readonly tempEntity?: string;
  };

  readonly grid: {
    readonly powerMode?: GridPowerMode;
    readonly powerEntity?: string;
    readonly powerUnit: PowerUnitOverride;
    readonly importPowerEntity?: string;
    readonly exportPowerEntity?: string;
    readonly directionEntity?: string;
    readonly signedPowerEntity?: string;
    readonly rawCandidateEntity?: string;
    readonly bothLowEntity?: string;
    readonly importConfirmedEntity?: string;
    readonly exportConfirmedEntity?: string;
    readonly voltageEntity?: string;
    readonly voltageUnit: VoltageUnitOverride;
    readonly l1VoltageEntity?: string;
    readonly l1CurrentEntity?: string;
    readonly l2VoltageEntity?: string;
    readonly l2CurrentEntity?: string;
    readonly l3VoltageEntity?: string;
    readonly l3CurrentEntity?: string;
  };

  readonly home: {
    readonly powerEntity?: string;
    readonly powerUnit: PowerUnitOverride;
    readonly voltageEntity?: string;
    readonly voltageUnit: VoltageUnitOverride;
    readonly phaseL1PowerEntity?: string;
    readonly phaseL2PowerEntity?: string;
    readonly phaseL3PowerEntity?: string;
    readonly apparentPowerEntity?: string;
    readonly loadPercentEntity?: string;
  };

  readonly inverter: {
    readonly statusEntity?: string;
    readonly supplyModeType: SupplyModeSourceType;
    readonly supplyEntity?: string;
    readonly inverterValues: readonly string[];
    readonly bypassValues: readonly string[];
    readonly acVoltageFallbackEntity?: string;
    readonly alarmActiveEntity?: string;
    readonly alarmSummaryEntity?: string;
    readonly alarmCodeEntity?: string;
    readonly alarmDisagreementEntity?: string;
    readonly faultCountEntity?: string;
    readonly faultPointerEntity?: string;
    readonly pvTempEntity?: string;
    readonly inverterTempEntity?: string;
    readonly transformerTempEntity?: string;
    readonly ambientTempEntity?: string;
    readonly busPosVoltageEntity?: string;
    readonly busNegVoltageEntity?: string;
    readonly ratedPowerEntity?: string;
    readonly serialEntity?: string;
    readonly firmwareEntity?: string;
  };

  readonly subscribedEntities: readonly string[];
  readonly presentFields: readonly string[];
  readonly missingRequiredEntities: readonly string[];
}
