/**
 * @param {string} featureFlagName
 * @returns {boolean|null}
 */
function getLocalOverride(featureFlagName) {
	const envVarName = `LOCAL_FEATURE_FLAG_${featureFlagName.toUpperCase().replace(/-/g, '_')}`;
	const value = process.env[envVarName];
	if (!value) return null;
	return value === 'true';
}

/**
 * @param {{ endpoint?: string, timeToLiveInMinutes: string | number }} [options]
 * @returns {(featureFlagName: string, localPlanningAuthorityCode?: string) => Promise<boolean>}
 */
exports.isFeatureActive = (options) => async (featureFlagName, localPlanningAuthorityCode) => {
	const localOverride = getLocalOverride(featureFlagName);
	if (localOverride !== null) return localOverride;
	if (process.env.FEATURE_FLAGS_SETTING === 'ALL_ON') return true;

	if (!options?.endpoint || typeof options.endpoint !== 'string' || options.endpoint.length <= 1) {
		return false;
	}

	const { AppConfigurationClient } = require('@azure/app-configuration');
	const logger = require('./lib/logger');

	const appConfigClient = new AppConfigurationClient(options.endpoint);

	let flagName = featureFlagName.toString().trim();

	if (!flagName) {
		logger.error('A feature flag key must be supplied.');
		return false;
	}

	let featureFlagConfiguration;

	// Retrieving feature flag configuration from Azure
	try {
		const azureFeatureFlagConfiguration = await appConfigClient.getConfigurationSetting({
			key: `.appconfig.featureflag/${flagName}`
		});

		if (azureFeatureFlagConfiguration && typeof azureFeatureFlagConfiguration === 'object') {
			featureFlagConfiguration = JSON.parse(azureFeatureFlagConfiguration.value);
		} else {
			logger.info(`Retrieved invalid feature flag configuration; retrieved value follows...`);
			logger.info(azureFeatureFlagConfiguration);
			return false;
		}
	} catch (error) {
		logger.error(error);
		return false;
	}

	const userGroup = featureFlagConfiguration.conditions.client_filters[0].parameters.Audience.Users;
	const isUserInUserGroup =
		(Array.isArray(userGroup) && !userGroup.length) ||
		userGroup.includes(localPlanningAuthorityCode);
	logger.info(
		'Feature flag: ' +
			featureFlagConfiguration.id +
			' ' +
			featureFlagConfiguration.enabled +
			', is LPA (' +
			localPlanningAuthorityCode +
			') in feature flag user group: ' +
			isUserInUserGroup
	);
	return featureFlagConfiguration.enabled && isUserInUserGroup;
};
