import {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';

export class RealDebrid implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Real-Debrid',
		name: 'realDebrid',
		icon: { light: 'file:realDebrid.svg', dark: 'file:realDebrid.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + " : " + $parameter["resource"]}}',
		description: 'Manage your Real-Debrid account through its REST API',
		defaults: { name: 'Real-Debrid' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'realDebridApi', required: true }],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Download', value: 'download' },
					{ name: 'Torrent', value: 'torrent' },
					{ name: 'Unrestrict', value: 'unrestrict' },
					{ name: 'User', value: 'user' },
				],
				default: 'torrent',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['torrent'] } },
				options: [
					{ name: 'Add Magnet', value: 'addMagnet', action: 'Add a magnet link' },
					{ name: 'Delete', value: 'delete', action: 'Delete a torrent' },
					{ name: 'Get Info', value: 'getInfo', action: 'Get info about a torrent' },
					{ name: 'Get Many', value: 'getMany', action: 'Get many torrents' },
				],
				default: 'getMany',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['download'] } },
				options: [{ name: 'Get Many', value: 'getMany', action: 'Get many downloads' }],
				default: 'getMany',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['unrestrict'] } },
				options: [{ name: 'Link', value: 'link', action: 'Unrestrict a link' }],
				default: 'link',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['user'] } },
				options: [{ name: 'Get', value: 'get', action: 'Get the account info' }],
				default: 'get',
			},
			{
				displayName: 'Torrent ID',
				name: 'torrentId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['torrent'], operation: ['getInfo', 'delete'] } },
			},
			{
				displayName: 'Magnet',
				name: 'magnet',
				type: 'string',
				default: '',
				required: true,
				displayOptions: { show: { resource: ['torrent'], operation: ['addMagnet'] } },
			},
			{
				displayName: 'Link',
				name: 'link',
				type: 'string',
				default: '',
				required: true,
				description: 'The hoster link to unrestrict',
				displayOptions: { show: { resource: ['unrestrict'], operation: ['link'] } },
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const credentials = await this.getCredentials('realDebridApi', i);
				const baseURL = (credentials.baseUrl as string).replace(/\/+$/, '');
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const param = <T>(name: string, fallback?: T) =>
					this.getNodeParameter(name, i, fallback as T) as T;

				const request = (
					method: IHttpRequestMethods,
					url: string,
					form?: IDataObject,
				) => {
					const options: IHttpRequestOptions = { method, baseURL, url, json: true };
					if (form) {
						options.body = new URLSearchParams(form as Record<string, string>);
						options.headers = { 'content-type': 'application/x-www-form-urlencoded' };
					}
					return this.helpers.httpRequestWithAuthentication.call(this, 'realDebridApi', options);
				};

				const handlers: Record<string, () => Promise<unknown>> = {
					'user:get': () => request('GET', '/user'),
					'torrent:getMany': () => request('GET', '/torrents'),
					'torrent:getInfo': () => request('GET', `/torrents/info/${param<string>('torrentId')}`),
					'torrent:addMagnet': () =>
						request('POST', '/torrents/addMagnet', { magnet: param<string>('magnet') }),
					'torrent:delete': async () => {
						const torrentId = param<string>('torrentId');
						await request('DELETE', `/torrents/delete/${torrentId}`);
						return { success: true, torrentId };
					},
					'download:getMany': () => request('GET', '/downloads'),
					'unrestrict:link': () =>
						request('POST', '/unrestrict/link', { link: param<string>('link') }),
				};

				const handler = handlers[`${resource}:${operation}`];
				if (!handler) {
					throw new NodeOperationError(
						this.getNode(),
						`Unsupported operation: ${resource} / ${operation}`,
						{ itemIndex: i },
					);
				}

				const response = await handler();
				if (Array.isArray(response)) {
					for (const element of response) {
						returnData.push({ json: element as IDataObject, pairedItem: { item: i } });
					}
				} else {
					returnData.push({ json: response as IDataObject, pairedItem: { item: i } });
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
