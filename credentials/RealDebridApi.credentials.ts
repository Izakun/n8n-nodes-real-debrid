import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class RealDebridApi implements ICredentialType {
	name = 'realDebridApi';

	displayName = 'Real-Debrid API';

	icon = 'file:realDebridApi.svg' as const;

	documentationUrl = 'https://api.real-debrid.com/';

	properties: INodeProperties[] = [
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://api.real-debrid.com/rest/1.0',
			required: true,
			description: 'Real-Debrid REST API base URL',
		},
		{
			displayName: 'API Token',
			name: 'apiToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your Real-Debrid API token (from https://real-debrid.com/apitoken)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiToken}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl}}',
			url: '/user',
		},
	};
}
